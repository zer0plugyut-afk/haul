// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "./interfaces/IERC20.sol";
import {IHaulFactory} from "./interfaces/IHaulFactory.sol";

/// @title Haul
/// @notice Fully-backed ERC-20 basket of tokenized stocks.
/// @dev Minting pulls the exact component amounts and may take a creator fee
///      plus a platform fee, paid in newly minted haul tokens. Redeeming burns
///      haul tokens and returns the components, with no fee. Minting may be
///      paused by the factory; redeem is always available. There is no admin
///      withdrawal of user funds.
contract Haul is IERC20 {
    uint256 public constant HAUL_PRECISION = 1e18;
    uint16 public constant BPS_DENOMINATOR = 10_000;
    uint8 public constant decimals = 18;

    string public name;
    string public symbol;
    string public tagline;
    address public immutable creator;
    address public immutable factory;
    uint256 public immutable createdAt;
    uint16 public immutable creatorFeeBps;
    uint16 public immutable platformFeeBps;
    uint256 public immutable minMint;
    uint8 public immutable horizonYears; // 1, 3 or 5; 0 if unset

    address[] internal _tokens;
    uint256[] internal _unitsPerHaul;

    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    uint256 public holderCount;
    bool public mintingPaused;

    event Minted(
        address indexed account, uint256 gross, uint256 toUser, uint256 creatorFee, uint256 platformFee
    );
    event Redeemed(address indexed account, uint256 amount);
    event MintingPausedSet(bool paused);

    error NotFactory();
    error ZeroAddress();
    error ZeroAmount();
    error BelowMinMint();
    error MintingIsPaused();
    error InsufficientBalance();
    error InsufficientAllowance();
    error TransferFailed();
    error Locked();

    uint256 private _locked = 1;

    modifier nonReentrant() {
        if (_locked != 1) revert Locked();
        _locked = 2;
        _;
        _locked = 1;
    }

    constructor(
        string memory name_,
        string memory symbol_,
        string memory tagline_,
        address creator_,
        address factory_,
        address[] memory tokens_,
        uint256[] memory unitsPerHaul_,
        uint16 creatorFeeBps_,
        uint16 platformFeeBps_,
        uint256 minMint_,
        uint8 horizonYears_
    ) {
        if (creator_ == address(0) || factory_ == address(0)) revert ZeroAddress();
        name = name_;
        symbol = symbol_;
        tagline = tagline_;
        creator = creator_;
        factory = factory_;
        createdAt = block.timestamp;
        creatorFeeBps = creatorFeeBps_;
        platformFeeBps = platformFeeBps_;
        minMint = minMint_;
        horizonYears = horizonYears_;
        _tokens = tokens_;
        _unitsPerHaul = unitsPerHaul_;
    }

    function tokens() external view returns (address[] memory) {
        return _tokens;
    }

    function unitsPerHaul() external view returns (uint256[] memory) {
        return _unitsPerHaul;
    }

    function components() external view returns (address[] memory, uint256[] memory) {
        return (_tokens, _unitsPerHaul);
    }

    function componentCount() external view returns (uint256) {
        return _tokens.length;
    }

    /// @notice Component amounts that must be deposited to mint `gross` haul tokens.
    function requiredForMint(uint256 gross) public view returns (uint256[] memory amounts) {
        amounts = new uint256[](_tokens.length);
        for (uint256 i; i < _tokens.length; ++i) {
            amounts[i] = _mulCeil(_unitsPerHaul[i], gross, HAUL_PRECISION);
        }
    }

    /// @notice Component amounts returned when redeeming `amount` haul tokens.
    function proceedsForRedeem(uint256 amount) public view returns (uint256[] memory amounts) {
        amounts = new uint256[](_tokens.length);
        for (uint256 i; i < _tokens.length; ++i) {
            amounts[i] = _mulFloor(_unitsPerHaul[i], amount, HAUL_PRECISION);
        }
    }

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
    function mint(uint256 gross) external nonReentrant returns (uint256 toUser) {
        if (mintingPaused) revert MintingIsPaused();
        if (gross == 0) revert ZeroAmount();
        if (gross < minMint) revert BelowMinMint();

        uint256 creatorFee;
        uint256 platformFee;
        (toUser, creatorFee, platformFee) = _splitFees(gross);

        uint256 n = _tokens.length;
        for (uint256 i; i < n; ++i) {
            uint256 needed = _mulCeil(_unitsPerHaul[i], gross, HAUL_PRECISION);
            _safeTransferFrom(_tokens[i], msg.sender, address(this), needed);
        }

        if (creatorFee > 0) _mint(creator, creatorFee);
        if (platformFee > 0) _mint(IHaulFactory(factory).platformRecipient(), platformFee);
        _mint(msg.sender, toUser);

        emit Minted(msg.sender, gross, toUser, creatorFee, platformFee);
    }

    /// @notice Burn `amount` haul tokens and receive your pro-rata share of each component. Free of fees.
    function redeem(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        _burn(msg.sender, amount);

        uint256 n = _tokens.length;
        for (uint256 i; i < n; ++i) {
            uint256 payout = _mulFloor(_unitsPerHaul[i], amount, HAUL_PRECISION);
            if (payout > 0) _safeTransfer(_tokens[i], msg.sender, payout);
        }

        emit Redeemed(msg.sender, amount);
    }

    function setMintingPaused(bool paused) external {
        if (msg.sender != factory) revert NotFactory();
        mintingPaused = paused;
        emit MintingPausedSet(paused);
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        if (spender == address(0)) revert ZeroAddress();
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        _transfer(msg.sender, to, amount);
        return true;
    }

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

    function _safeTransfer(address token, address to, uint256 amount) internal {
        (bool ok, bytes memory data) = token.call(abi.encodeWithSelector(IERC20.transfer.selector, to, amount));
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
    }

    function _safeTransferFrom(address token, address from, address to, uint256 amount) internal {
        (bool ok, bytes memory data) =
            token.call(abi.encodeWithSelector(IERC20.transferFrom.selector, from, to, amount));
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
    }
}
