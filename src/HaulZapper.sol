// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "./interfaces/IERC20.sol";
import {IHaulFactory} from "./interfaces/IHaulFactory.sol";
import {Haul} from "./Haul.sol";
import {MockDex} from "./mocks/MockDex.sol";
import {ReentrancyGuard} from "./lib/ReentrancyGuard.sol";
import {SafeERC20} from "./lib/SafeERC20.sol";

/// @title HaulZapper
/// @notice Testnet helper: buy a haul's components with Circle USDC via MockDex, then mint.
/// @dev Redeem is always in-kind on the haul itself, never through this contract.
///      On mainnet a production zap would route through Aerodrome or Uniswap.
contract HaulZapper is ReentrancyGuard {
    using SafeERC20 for IERC20;

    MockDex public immutable dex;
    IERC20 public immutable usdc;
    IHaulFactory public immutable factory;
    address public immutable owner;

    event MintedWithUsdc(address indexed haul, address indexed buyer, uint256 gross, uint256 toUser, uint256 paid);
    event Rescued(address indexed token, address indexed to, uint256 amount);

    error ZeroAmount();
    error Slippage();
    error Expired();
    error NotHaul();
    error MintingIsPaused();
    error TransferFailed();
    error NotOwner();
    error ZeroAddress();
    error CannotRescueUsdc();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(address dex_, address factory_) {
        if (dex_ == address(0) || factory_ == address(0)) revert ZeroAddress();
        dex = MockDex(dex_);
        usdc = IERC20(address(MockDex(dex_).usdc()));
        factory = IHaulFactory(factory_);
        owner = msg.sender;
    }

    /// @notice USDC required to mint `gross` haul tokens at the current MockDex prices.
    function quoteMint(address haul, uint256 gross) public view returns (uint256 usdcNeeded, uint256[] memory amounts) {
        amounts = Haul(haul).requiredForMint(gross);
        address[] memory tokens = Haul(haul).tokens();
        for (uint256 i; i < tokens.length; ++i) {
            usdcNeeded += dex.quote(tokens[i], amounts[i]);
        }
    }

    /// @notice Pull USDC from the caller, buy every component, mint the haul, and send haul tokens to the caller.
    /// @param maxUsdc Slippage cap, in USDC base units (6 decimals).
    /// @param deadline Unix timestamp after which this call reverts.
    function mintWithUsdc(address haul, uint256 gross, uint256 maxUsdc, uint256 deadline)
        external
        nonReentrant
        returns (uint256 toUser, uint256 paid)
    {
        if (block.timestamp > deadline) revert Expired();
        if (gross == 0) revert ZeroAmount();
        if (!factory.isHaul(haul)) revert NotHaul();
        if (factory.mintingGloballyPaused() || Haul(haul).mintingPaused()) revert MintingIsPaused();

        (paid,) = quoteMint(haul, gross);
        if (paid > maxUsdc) revert Slippage();
        _pullAndBuy(haul, gross, paid);
        toUser = Haul(haul).mint(gross);
        _payUser(haul, toUser);
        usdc.forceApprove(address(dex), 0);
        emit MintedWithUsdc(haul, msg.sender, gross, toUser, paid);
    }

    function _pullAndBuy(address haul, uint256 gross, uint256 paid) internal {
        usdc.safeTransferFrom(msg.sender, address(this), paid);
        usdc.forceApprove(address(dex), paid);
        address[] memory tokens = Haul(haul).tokens();
        uint256[] memory amounts = Haul(haul).requiredForMint(gross);
        uint256 n = tokens.length;
        for (uint256 i; i < n; ++i) {
            dex.buy(tokens[i], amounts[i], type(uint256).max);
            IERC20(tokens[i]).forceApprove(haul, amounts[i]);
        }
    }

    function _payUser(address haul, uint256 toUser) internal {
        if (toUser > 0) {
            bool ok = Haul(haul).transfer(msg.sender, toUser);
            if (!ok) revert TransferFailed();
        }
    }

    /// @notice Recover a token left on the zapper. USDC held mid-swap should not accumulate;
    ///         still blocked from sweeping USDC to avoid touching a user's in-flight payment.
    function rescue(address token, address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        if (token == address(usdc)) revert CannotRescueUsdc();
        IERC20(token).safeTransfer(to, amount);
        emit Rescued(token, to, amount);
    }
}
