// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "../interfaces/IERC20.sol";
import {SafeERC20} from "../lib/SafeERC20.sol";

interface ISlipstreamRouter {
    struct ExactInputSingleParams {
        address tokenIn;
        address tokenOut;
        int24 tickSpacing;
        address recipient;
        uint256 deadline;
        uint256 amountIn;
        uint256 amountOutMinimum;
        uint160 sqrtPriceLimitX96;
    }

    struct ExactOutputSingleParams {
        address tokenIn;
        address tokenOut;
        int24 tickSpacing;
        address recipient;
        uint256 deadline;
        uint256 amountOut;
        uint256 amountInMaximum;
        uint160 sqrtPriceLimitX96;
    }

    function exactInputSingle(ExactInputSingleParams calldata params) external payable returns (uint256 amountOut);
    function exactOutputSingle(ExactOutputSingleParams calldata params) external payable returns (uint256 amountIn);
}

interface ISlipstreamPool {
    function token0() external view returns (address);
    function token1() external view returns (address);
    function tickSpacing() external view returns (int24);
    function slot0()
        external
        view
        returns (uint160 sqrtPriceX96, int24 tick, uint16, uint16, uint16, bool);
}

/// @title AerodromeDex
/// @notice MockDex-shaped adapter that buys and sells official B20s against native USDC
///         through Aerodrome Slipstream (exact-output buy, exact-input sell).
/// @dev `quote` and `priceUsdcPerShare` use the pool mid price plus a small premium so a
///      subsequent swap should not exceed the quoted USDC. Unused USDC is refunded to the caller.
contract AerodromeDex {
    using SafeERC20 for IERC20;

    uint256 public constant SHARE = 1e8;
    uint16 public constant BPS = 10_000;

    IERC20 public immutable usdc;
    ISlipstreamRouter public immutable router;
    address public owner;
    /// @notice Added to the mid-price quote to cover pool fee and a sliver of impact. Default 1%.
    uint16 public quotePremiumBps = 100;

    struct Pool {
        address pool;
        int24 tickSpacing;
    }

    mapping(address => Pool) public pools;

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event PoolSet(address indexed token, address pool, int24 tickSpacing);
    event QuotePremiumSet(uint16 bps);
    event Bought(address indexed buyer, address indexed token, uint256 amount, uint256 usdcPaid);
    event Sold(address indexed seller, address indexed token, uint256 amount, uint256 usdcPaid);

    error NotOwner();
    error ZeroAddress();
    error NoPool();
    error Slippage();
    error InvalidPremium();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(address usdc_, address router_, address owner_) {
        if (usdc_ == address(0) || router_ == address(0) || owner_ == address(0)) revert ZeroAddress();
        usdc = IERC20(usdc_);
        router = ISlipstreamRouter(router_);
        owner = owner_;
        emit OwnershipTransferred(address(0), owner_);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    function setQuotePremiumBps(uint16 bps) external onlyOwner {
        if (bps > 500) revert InvalidPremium();
        quotePremiumBps = bps;
        emit QuotePremiumSet(bps);
    }

    function setPool(address token, address pool) external onlyOwner {
        if (token == address(0) || pool == address(0)) revert ZeroAddress();
        ISlipstreamPool p = ISlipstreamPool(pool);
        address t0 = p.token0();
        address t1 = p.token1();
        if (!((t0 == address(usdc) && t1 == token) || (t1 == address(usdc) && t0 == token))) revert NoPool();
        int24 spacing = p.tickSpacing();
        pools[token] = Pool(pool, spacing);
        emit PoolSet(token, pool, spacing);
    }

    /// @notice USDC (6 decimals) mid price of 1 share (1e8 raw units), plus the quote premium.
    function priceUsdcPerShare(address token) public view returns (uint256) {
        uint256 mid = _midUsdc(token, SHARE);
        return mid + (mid * quotePremiumBps) / BPS;
    }

    /// @notice USDC (6 decimals) needed to buy `amount` raw units of `token` (ceil, includes premium).
    function quote(address token, uint256 amount) public view returns (uint256) {
        if (amount == 0) return 0;
        uint256 mid = _midUsdc(token, amount);
        return mid + (mid * quotePremiumBps) / BPS;
    }

    function buy(address token, uint256 amount, uint256 maxUsdc) external returns (uint256 paid) {
        if (amount == 0) revert Slippage();
        Pool memory info = pools[token];
        if (info.pool == address(0)) revert NoPool();
        uint256 ceiling = quote(token, amount);
        if (ceiling > maxUsdc) revert Slippage();
        usdc.safeTransferFrom(msg.sender, address(this), ceiling);
        usdc.forceApprove(address(router), ceiling);
        paid = router.exactOutputSingle(
            ISlipstreamRouter.ExactOutputSingleParams({
                tokenIn: address(usdc),
                tokenOut: token,
                tickSpacing: info.tickSpacing,
                recipient: msg.sender,
                deadline: block.timestamp,
                amountOut: amount,
                amountInMaximum: ceiling,
                sqrtPriceLimitX96: 0
            })
        );
        usdc.forceApprove(address(router), 0);
        if (paid < ceiling) usdc.safeTransfer(msg.sender, ceiling - paid);
        emit Bought(msg.sender, token, amount, paid);
    }

    function sell(address token, uint256 amount, uint256 minUsdc) external returns (uint256 paid) {
        if (amount == 0) revert Slippage();
        Pool memory info = pools[token];
        if (info.pool == address(0)) revert NoPool();
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        IERC20(token).forceApprove(address(router), amount);
        paid = router.exactInputSingle(
            ISlipstreamRouter.ExactInputSingleParams({
                tokenIn: token,
                tokenOut: address(usdc),
                tickSpacing: info.tickSpacing,
                recipient: msg.sender,
                deadline: block.timestamp,
                amountIn: amount,
                amountOutMinimum: minUsdc,
                sqrtPriceLimitX96: 0
            })
        );
        IERC20(token).forceApprove(address(router), 0);
        emit Sold(msg.sender, token, amount, paid);
    }

    /// @dev USDC mid cost of `amount` raw token units, rounded up. Reverts if the pool is unset or unpriced.
    function _midUsdc(address token, uint256 amount) internal view returns (uint256) {
        Pool memory info = pools[token];
        if (info.pool == address(0)) revert NoPool();
        (uint160 sqrtPriceX96,,,,,) = ISlipstreamPool(info.pool).slot0();
        if (sqrtPriceX96 == 0) revert NoPool();
        address token0 = ISlipstreamPool(info.pool).token0();
        uint256 sqrtP = uint256(sqrtPriceX96);
        uint256 q96 = 1 << 96;
        // USDC is token0: token1/token0 = (sqrtP / 2^96)^2, so usdc = amount * 2^192 / sqrtP^2
        // USDC is token1: usdc = amount * sqrtP^2 / 2^192
        if (token0 == address(usdc)) {
            uint256 a = _mulDiv(amount, q96, sqrtP);
            return _mulDivUp(a, q96, sqrtP);
        }
        uint256 b = _mulDiv(amount, sqrtP, q96);
        return _mulDivUp(b, sqrtP, q96);
    }

    function _mulDiv(uint256 a, uint256 b, uint256 d) internal pure returns (uint256) {
        return (a * b) / d;
    }

    function _mulDivUp(uint256 a, uint256 b, uint256 d) internal pure returns (uint256) {
        return (a * b + (d - 1)) / d;
    }
}
