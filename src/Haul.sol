// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "./interfaces/IERC20.sol";
import {IHaulFactory} from "./interfaces/IHaulFactory.sol";
import {ReentrancyGuard} from "./lib/ReentrancyGuard.sol";
import {SafeERC20} from "./lib/SafeERC20.sol";
import {B20Constants} from "./b20/B20Constants.sol";
import {B20Policy} from "./b20/B20Policy.sol";
import {MockDex} from "./mocks/MockDex.sol";

/// @title Haul
/// @notice Fully-backed ERC-20 basket of tokenized stocks (or of other hauls).
/// @dev Minting pulls the exact component amounts and may take a creator fee
///      plus a platform fee, paid in newly minted haul tokens. Redeeming burns
///      haul tokens and returns the components, with no fee. Minting may be
///      paused by the factory (or a global factory pause); redeem is always
///      available. Component inventory cannot be rescued. There is no admin
///      withdrawal of user funds.
///      Target weights are frozen at creation. When live weights drift past
///      the band, anyone may call rebalance(), which trades through the
///      testnet MockDex, updates units per haul, and pays the caller a small
///      keeper reward from the USDC proceeds.
contract Haul is IERC20, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant HAUL_PRECISION = 1e18;
    uint16 public constant BPS_DENOMINATOR = 10_000;
    uint16 public constant MAX_SLIPPAGE_BPS = 100; // 1%
    uint16 public constant KEEPER_REWARD_BPS = 10; // 0.10% of USDC sold
    uint8 public constant decimals = 18;

    string public name;
    string public symbol;
    string public tagline;
    address public immutable creator;
    address public immutable factory;
    address public immutable dex;
    uint256 public immutable createdAt;
    uint16 public immutable creatorFeeBps;
    uint16 public immutable platformFeeBps;
    uint256 public immutable minMint;
    /// @notice 0 = 3 months, 1 = 1 year, 3 or 5 = multi-year. See factory validation.
    uint8 public immutable horizonYears;
    /// @notice Max absolute weight error (bps vs 10_000) before rebalance is allowed.
    uint16 public immutable driftBandBps;

    address[] internal _tokens;
    uint256[] internal _unitsPerHaul;
    uint16[] internal _targetWeightBps;

    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    uint256 public holderCount;
    bool public mintingPaused;
    uint256 public lastRebalanceAt;

    event Minted(address indexed account, uint256 gross, uint256 toUser, uint256 creatorFee, uint256 platformFee);
    event Redeemed(address indexed account, uint256 amount);
    event MintingPausedSet(bool paused);
    event Rescued(address indexed token, address indexed to, uint256 amount);
    event Rebalanced(address indexed caller, uint16 maxDriftBps, uint256 keeperRewardUsdc);

    error NotFactory();
    error ZeroAddress();
    error ZeroAmount();
    error BelowMinMint();
    error MintingIsPaused();
    error InsufficientBalance();
    error InsufficientAllowance();
    error CannotRescueComponent();
    error InvalidWeights();
    error PolicyForbids(bytes32 scope, address account);
    error InvalidDriftBand();
    error NoDex();
    error CannotRebalanceNested();
    error DriftWithinBand();
    error NothingToRebalance();
    error ZeroUnits();

    /// @notice Packed constructor arguments, to stay under the stack limit.
    struct Init {
        string name;
        string symbol;
        string tagline;
        address creator;
        address factory;
        address[] tokens;
        uint256[] unitsPerHaul;
        uint16[] targetWeightBps;
        uint16 creatorFeeBps;
        uint16 platformFeeBps;
        uint256 minMint;
        uint8 horizonYears;
        uint16 driftBandBps;
    }

    constructor(Init memory i) {
        if (i.creator == address(0) || i.factory == address(0)) revert ZeroAddress();
        uint256 n = i.tokens.length;
        if (i.targetWeightBps.length != n) revert InvalidWeights();
        uint256 sum;
        for (uint256 k; k < n; ++k) {
            if (i.targetWeightBps[k] == 0) revert InvalidWeights();
            sum += i.targetWeightBps[k];
        }
        if (sum != BPS_DENOMINATOR) revert InvalidWeights();
        if (i.driftBandBps < 100 || i.driftBandBps > 2_000) revert InvalidDriftBand();
        name = i.name;
        symbol = i.symbol;
        tagline = i.tagline;
        creator = i.creator;
        factory = i.factory;
        dex = IHaulFactory(i.factory).dex();
        createdAt = block.timestamp;
        creatorFeeBps = i.creatorFeeBps;
        platformFeeBps = i.platformFeeBps;
        minMint = i.minMint;
        horizonYears = i.horizonYears;
        driftBandBps = i.driftBandBps;
        _tokens = i.tokens;
        _unitsPerHaul = i.unitsPerHaul;
        _targetWeightBps = i.targetWeightBps;
    }

    /// @notice Frozen component token addresses, in order.
    function tokens() external view returns (address[] memory) {
        return _tokens;
    }

    /// @notice Units of each component required to back one haul token (8 decimals for stocks).
    ///         Updated when a rebalance lands.
    function unitsPerHaul() external view returns (uint256[] memory) {
        return _unitsPerHaul;
    }

    /// @notice Frozen target weights, in basis points, summing to 10_000.
    function targetWeightBps() external view returns (uint16[] memory) {
        return _targetWeightBps;
    }

    /// @notice Component addresses and units together.
    function components() external view returns (address[] memory, uint256[] memory) {
        return (_tokens, _unitsPerHaul);
    }

    /// @notice Number of underlying tokens in this haul.
    function componentCount() external view returns (uint256) {
        return _tokens.length;
    }

    /// @notice Whether `token` is a backing component (and therefore not rescuable).
    function isComponent(address token) public view returns (bool) {
        uint256 n = _tokens.length;
        for (uint256 i; i < n; ++i) {
            if (_tokens[i] == token) return true;
        }
        return false;
    }

    /// @notice Live weights in bps from current vault balances and MockDex prices.
    function currentWeightBps() public view returns (uint16[] memory weights) {
        (weights,) = _weightsAndTotal();
    }

    /// @notice Largest absolute gap between current and target weights, in bps.
    function maxDriftBps() public view returns (uint16) {
        (uint16[] memory weights,) = _weightsAndTotal();
        return _maxDrift(weights);
    }

    /// @notice True when supply is live, every component has a MockDex price, and drift exceeds the band.
    function canRebalance() public view returns (bool) {
        if (dex == address(0) || totalSupply == 0) return false;
        if (_hasUnpricedOrNested()) return false;
        return maxDriftBps() >= driftBandBps;
    }

    /// @notice Component amounts that must be deposited to mint `gross` haul tokens (ceil).
    function requiredForMint(uint256 gross) public view returns (uint256[] memory amounts) {
        amounts = new uint256[](_tokens.length);
        for (uint256 i; i < _tokens.length; ++i) {
            amounts[i] = _mulCeil(_unitsPerHaul[i], gross, HAUL_PRECISION);
        }
    }

    /// @notice Component amounts returned when redeeming `amount` haul tokens (floor).
    function proceedsForRedeem(uint256 amount) public view returns (uint256[] memory amounts) {
        amounts = new uint256[](_tokens.length);
        for (uint256 i; i < _tokens.length; ++i) {
            amounts[i] = _mulFloor(_unitsPerHaul[i], amount, HAUL_PRECISION);
        }
    }

    /// @notice Fee split and component amounts for a `gross` mint.
    function previewMint(uint256 gross)
        external
        view
        returns (uint256 toUser, uint256 creatorFee, uint256 platformFee, uint256[] memory componentsNeeded)
    {
        (toUser, creatorFee, platformFee) = _splitFees(gross);
        componentsNeeded = requiredForMint(gross);
    }

    /// @notice Deposit the components for `gross` haul tokens. Fees are paid in
    ///         newly minted haul tokens to the creator and the platform; the
    ///         caller receives the remainder. The vault stays fully backed.
    /// @dev Reverts if this haul or the factory has minting paused. Redeem is unaffected.
    function mint(uint256 gross) external nonReentrant returns (uint256 toUser) {
        if (mintingPaused || IHaulFactory(factory).mintingGloballyPaused()) revert MintingIsPaused();
        if (gross == 0) revert ZeroAmount();
        if (gross < minMint) revert BelowMinMint();

        uint256 creatorFee;
        uint256 platformFee;
        (toUser, creatorFee, platformFee) = _splitFees(gross);

        uint256 n = _tokens.length;
        for (uint256 i; i < n; ++i) {
            address token = _tokens[i];
            _requireTransferPolicies(token, msg.sender, address(this), address(this));
            uint256 needed = _mulCeil(_unitsPerHaul[i], gross, HAUL_PRECISION);
            IERC20(token).safeTransferFrom(msg.sender, address(this), needed);
        }

        if (creatorFee > 0) _mint(creator, creatorFee);
        if (platformFee > 0) _mint(IHaulFactory(factory).platformRecipient(), platformFee);
        _mint(msg.sender, toUser);

        emit Minted(msg.sender, gross, toUser, creatorFee, platformFee);
    }

    /// @notice Burn `amount` haul tokens and receive your pro-rata share of each component.
    /// @dev Always available, even when minting is paused. No fee.
    function redeem(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        _burn(msg.sender, amount);

        uint256 n = _tokens.length;
        for (uint256 i; i < n; ++i) {
            address token = _tokens[i];
            _requireTransferPolicies(token, address(this), msg.sender, address(this));
            uint256 payout = _mulFloor(_unitsPerHaul[i], amount, HAUL_PRECISION);
            if (payout > 0) IERC20(token).safeTransfer(msg.sender, payout);
        }

        emit Redeemed(msg.sender, amount);
    }

    /// @notice Trade the vault back to target weights once drift exceeds the band.
    ///         Anyone may call. Swaps go through the testnet MockDex with a 1% slippage
    ///         cap. The caller is paid KEEPER_REWARD_BPS of the USDC sold, plus dust.
    function rebalance() external nonReentrant {
        if (dex == address(0)) revert NoDex();
        if (totalSupply == 0) revert NothingToRebalance();
        if (_hasUnpricedOrNested()) revert CannotRebalanceNested();

        uint256 n = _tokens.length;
        uint256[] memory values = new uint256[](n);
        uint256 total;
        MockDex shop = MockDex(dex);
        for (uint256 i; i < n; ++i) {
            values[i] = shop.quote(_tokens[i], IERC20(_tokens[i]).balanceOf(address(this)));
            total += values[i];
        }
        if (total == 0) revert NothingToRebalance();

        uint16[] memory weights = new uint16[](n);
        for (uint256 i; i < n; ++i) {
            weights[i] = uint16((values[i] * BPS_DENOMINATOR) / total);
        }
        uint16 drift = _maxDrift(weights);
        if (drift < driftBandBps) revert DriftWithinBand();

        uint256 usdcGot = _sellOverweight(shop, values, total);
        uint256 reward = (usdcGot * KEEPER_REWARD_BPS) / BPS_DENOMINATOR;
        uint256 toSpend = usdcGot - reward;
        _buyUnderweight(shop, values, total, toSpend);
        _syncUnits();

        IERC20 usdc = IERC20(address(shop.usdc()));
        uint256 leftover = usdc.balanceOf(address(this));
        if (leftover > 0) usdc.safeTransfer(msg.sender, leftover);
        lastRebalanceAt = block.timestamp;
        emit Rebalanced(msg.sender, drift, leftover);
    }

    /// @notice Pause or unpause minting on this haul. Redeem remains available. Factory only.
    function setMintingPaused(bool paused) external {
        if (msg.sender != factory) revert NotFactory();
        mintingPaused = paused;
        emit MintingPausedSet(paused);
    }

    /// @notice Recover a non-component token accidentally sent here. Factory only.
    /// @dev Cannot move backing inventory. The factory owner triggers this via `rescueFromHaul`.
    function rescue(address token, address to, uint256 amount) external {
        if (msg.sender != factory) revert NotFactory();
        if (isComponent(token)) revert CannotRescueComponent();
        if (to == address(0)) revert ZeroAddress();
        IERC20(token).safeTransfer(to, amount);
        emit Rescued(token, to, amount);
    }

    /// @inheritdoc IERC20
    function approve(address spender, uint256 amount) external returns (bool) {
        if (spender == address(0)) revert ZeroAddress();
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    /// @inheritdoc IERC20
    function transfer(address to, uint256 amount) external returns (bool) {
        _transfer(msg.sender, to, amount);
        return true;
    }

    /// @inheritdoc IERC20
    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        if (from != msg.sender) {
            uint256 allowed = allowance[from][msg.sender];
            if (allowed != type(uint256).max) {
                if (allowed < amount) revert InsufficientAllowance();
                unchecked {
                    allowance[from][msg.sender] = allowed - amount;
                }
            }
        }
        _transfer(from, to, amount);
        return true;
    }

    function _splitFees(uint256 gross)
        internal
        view
        returns (uint256 toUser, uint256 creatorFee, uint256 platformFee)
    {
        creatorFee = (gross * creatorFeeBps) / BPS_DENOMINATOR;
        platformFee = (gross * platformFeeBps) / BPS_DENOMINATOR;
        toUser = gross - creatorFee - platformFee;
    }

    function _mint(address to, uint256 amount) internal {
        if (to == address(0)) revert ZeroAddress();
        if (amount == 0) return;
        if (balanceOf[to] == 0) holderCount += 1;
        totalSupply += amount;
        balanceOf[to] += amount;
        emit Transfer(address(0), to, amount);
    }

    function _burn(address from, uint256 amount) internal {
        uint256 bal = balanceOf[from];
        if (bal < amount) revert InsufficientBalance();
        unchecked {
            balanceOf[from] = bal - amount;
            totalSupply -= amount;
        }
        if (balanceOf[from] == 0 && holderCount > 0) holderCount -= 1;
        emit Transfer(from, address(0), amount);
    }

    function _transfer(address from, address to, uint256 amount) internal {
        if (from == address(0) || to == address(0)) revert ZeroAddress();
        if (from == to) {
            if (balanceOf[from] < amount) revert InsufficientBalance();
            emit Transfer(from, to, amount);
            return;
        }
        uint256 bal = balanceOf[from];
        if (bal < amount) revert InsufficientBalance();
        bool toNew = balanceOf[to] == 0 && amount > 0;
        unchecked {
            balanceOf[from] = bal - amount;
            balanceOf[to] += amount;
        }
        if (balanceOf[from] == 0 && holderCount > 0) holderCount -= 1;
        if (toNew) holderCount += 1;
        emit Transfer(from, to, amount);
    }

    function _mulFloor(uint256 a, uint256 b, uint256 d) internal pure returns (uint256) {
        return (a * b) / d;
    }

    function _mulCeil(uint256 a, uint256 b, uint256 d) internal pure returns (uint256) {
        if (a == 0 || b == 0) return 0;
        return (a * b + (d - 1)) / d;
    }

    function _hasUnpricedOrNested() internal view returns (bool) {
        IHaulFactory fact = IHaulFactory(factory);
        MockDex shop = MockDex(dex);
        uint256 n = _tokens.length;
        for (uint256 i; i < n; ++i) {
            if (fact.isHaul(_tokens[i])) return true;
            if (shop.priceUsdcPerShare(_tokens[i]) == 0) return true;
        }
        return false;
    }

    function _weightsAndTotal() internal view returns (uint16[] memory weights, uint256 total) {
        uint256 n = _tokens.length;
        weights = new uint16[](n);
        if (dex == address(0) || _hasUnpricedOrNested()) return (weights, 0);
        MockDex shop = MockDex(dex);
        uint256[] memory values = new uint256[](n);
        for (uint256 i; i < n; ++i) {
            uint256 amt = totalSupply == 0 ? _unitsPerHaul[i] : IERC20(_tokens[i]).balanceOf(address(this));
            values[i] = shop.quote(_tokens[i], amt);
            total += values[i];
        }
        if (total == 0) return (weights, 0);
        for (uint256 i; i < n; ++i) {
            weights[i] = uint16((values[i] * BPS_DENOMINATOR) / total);
        }
    }

    function _maxDrift(uint16[] memory weights) internal view returns (uint16 maxDrift) {
        uint256 n = weights.length;
        for (uint256 i; i < n; ++i) {
            uint16 t = _targetWeightBps[i];
            uint16 w = weights[i];
            uint16 d = w > t ? w - t : t - w;
            if (d > maxDrift) maxDrift = d;
        }
    }

    function _sellOverweight(MockDex shop, uint256[] memory values, uint256 total) internal returns (uint256 usdcGot) {
        uint256 n = _tokens.length;
        uint256 share = shop.SHARE();
        for (uint256 i; i < n; ++i) {
            uint256 targetVal = (total * _targetWeightBps[i]) / BPS_DENOMINATOR;
            if (values[i] <= targetVal) continue;
            uint256 price = shop.priceUsdcPerShare(_tokens[i]);
            uint256 sellAmt = ((values[i] - targetVal) * share) / price;
            uint256 bal = IERC20(_tokens[i]).balanceOf(address(this));
            if (sellAmt > bal) sellAmt = bal;
            if (sellAmt == 0) continue;
            uint256 expected = shop.quote(_tokens[i], sellAmt);
            uint256 minOut = (expected * (BPS_DENOMINATOR - MAX_SLIPPAGE_BPS)) / BPS_DENOMINATOR;
            IERC20(_tokens[i]).forceApprove(address(shop), sellAmt);
            usdcGot += shop.sell(_tokens[i], sellAmt, minOut);
            IERC20(_tokens[i]).forceApprove(address(shop), 0);
        }
    }

    function _buyUnderweight(MockDex shop, uint256[] memory values, uint256 total, uint256 toSpend) internal {
        IERC20 usdc = IERC20(address(shop.usdc()));
        usdc.forceApprove(address(shop), toSpend);
        uint256 n = _tokens.length;
        uint256 share = shop.SHARE();
        uint256 spend = toSpend;
        for (uint256 i; i < n; ++i) {
            if (spend == 0) break;
            uint256 targetVal = (total * _targetWeightBps[i]) / BPS_DENOMINATOR;
            uint256 currentVal = shop.quote(_tokens[i], IERC20(_tokens[i]).balanceOf(address(this)));
            if (currentVal >= targetVal) continue;
            uint256 price = shop.priceUsdcPerShare(_tokens[i]);
            uint256 buyAmt = ((targetVal - currentVal) * share) / price;
            if (buyAmt == 0) continue;
            uint256 cost = shop.quote(_tokens[i], buyAmt);
            if (cost > spend) {
                buyAmt = (spend * share) / price;
                if (buyAmt == 0) continue;
                cost = shop.quote(_tokens[i], buyAmt);
                if (cost > spend) continue;
            }
            uint256 maxIn = (cost * (BPS_DENOMINATOR + MAX_SLIPPAGE_BPS)) / BPS_DENOMINATOR;
            if (maxIn > spend) maxIn = spend;
            spend -= shop.buy(_tokens[i], buyAmt, maxIn);
        }
        usdc.forceApprove(address(shop), 0);
    }

    function _syncUnits() internal {
        uint256 supply = totalSupply;
        uint256 n = _tokens.length;
        for (uint256 i; i < n; ++i) {
            uint256 u = (IERC20(_tokens[i]).balanceOf(address(this)) * HAUL_PRECISION) / supply;
            if (u == 0) revert ZeroUnits();
            _unitsPerHaul[i] = u;
        }
    }

    /// @dev Checks the three B20 transfer scopes: sender, receiver, executor.
    function _requireTransferPolicies(address token, address sender, address receiver, address executor) internal view {
        B20Policy.requireAuthorized(token, B20Constants.TRANSFER_SENDER_POLICY, sender);
        B20Policy.requireAuthorized(token, B20Constants.TRANSFER_RECEIVER_POLICY, receiver);
        B20Policy.requireAuthorized(token, B20Constants.TRANSFER_EXECUTOR_POLICY, executor);
    }
}
