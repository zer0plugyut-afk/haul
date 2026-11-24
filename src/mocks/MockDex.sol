// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "../interfaces/IERC20.sol";

/// @title MockDex
/// @notice Testnet-only shop that sells mock B20s for Circle USDC at a keeper-set price.
/// @dev Prices are USDC (6 decimals) per 1 share (1e8 raw units), intended to track the
///      live Coinbase / Chainlink NAV. This is not a real AMM. On mainnet, Haul would
///      buy components through Aerodrome or Uniswap with native USDC.
contract MockDex {
    uint256 public constant SHARE = 1e8;

    IERC20 public immutable usdc;
    address public owner;
    mapping(address => uint256) public priceUsdcPerShare;

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event PriceSet(address indexed token, uint256 priceUsdcPerShare);
    event Bought(address indexed buyer, address indexed token, uint256 amount, uint256 usdcPaid);
    event Sold(address indexed seller, address indexed token, uint256 amount, uint256 usdcPaid);

    error NotOwner();
    error ZeroAddress();
    error NoPrice();
    error Slippage();
    error TransferFailed();
    error LengthMismatch();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(address usdc_, address owner_) {
        if (usdc_ == address(0) || owner_ == address(0)) revert ZeroAddress();
        usdc = IERC20(usdc_);
        owner = owner_;
        emit OwnershipTransferred(address(0), owner_);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    function setPrice(address token, uint256 price) external onlyOwner {
        if (token == address(0)) revert ZeroAddress();
        priceUsdcPerShare[token] = price;
        emit PriceSet(token, price);
    }

    function setPrices(address[] calldata tokens, uint256[] calldata prices) external onlyOwner {
        if (tokens.length != prices.length) revert LengthMismatch();
        for (uint256 i; i < tokens.length; ++i) {
            if (tokens[i] == address(0)) revert ZeroAddress();
            priceUsdcPerShare[tokens[i]] = prices[i];
            emit PriceSet(tokens[i], prices[i]);
        }
    }

    /// @notice USDC (6 decimals) needed to buy `amount` raw units of `token`.
    function quote(address token, uint256 amount) public view returns (uint256) {
        uint256 p = priceUsdcPerShare[token];
        if (p == 0) revert NoPrice();
        return (amount * p + (SHARE - 1)) / SHARE;
    }

    function buy(address token, uint256 amount, uint256 maxUsdc) external returns (uint256 paid) {
        if (amount == 0) revert Slippage();
        paid = quote(token, amount);
        if (paid > maxUsdc) revert Slippage();
        _transferFrom(address(usdc), msg.sender, address(this), paid);
        _transfer(token, msg.sender, amount);
        emit Bought(msg.sender, token, amount, paid);
    }

    /// @notice Sell `amount` raw units of `token` to this shop for USDC at the keeper-set price.
    function sell(address token, uint256 amount, uint256 minUsdc) external returns (uint256 paid) {
        if (amount == 0) revert Slippage();
        paid = quote(token, amount);
        if (paid < minUsdc) revert Slippage();
        _transferFrom(token, msg.sender, address(this), amount);
        _transfer(address(usdc), msg.sender, paid);
        emit Sold(msg.sender, token, amount, paid);
    }

    function withdraw(address token, address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        _transfer(token, to, amount);
    }

    function _transfer(address token, address to, uint256 amount) internal {
        (bool ok, bytes memory data) = token.call(abi.encodeWithSelector(IERC20.transfer.selector, to, amount));
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
    }

    function _transferFrom(address token, address from, address to, uint256 amount) internal {
        (bool ok, bytes memory data) =
            token.call(abi.encodeWithSelector(IERC20.transferFrom.selector, from, to, amount));
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
    }
}
