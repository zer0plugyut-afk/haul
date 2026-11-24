// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "../interfaces/IERC20.sol";
import {B20Constants} from "../b20/B20Constants.sol";
import {B20Policy} from "../b20/B20Policy.sol";
import {IB20Policy} from "../b20/IB20Policy.sol";

/// @title MockStock
/// @notice Testnet stand-in for a Coinbase B20, including the B20 policy interface
///         (`policyId` / `updatePolicy` and transfer sender/receiver/executor checks)
///         so Haul and the zapper can use the same `_authorized` path as on mainnet.
/// @dev Testnet only. Not issued by any issuer and not a real security.
contract MockStock is IERC20, IB20Policy {
    string public name;
    string public symbol;
    uint8 public immutable decimals;
    uint256 public totalSupply;
    address public owner;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    mapping(bytes32 => uint64) private _policyId;

    error NotOwner();
    error ZeroAddress();
    error InsufficientBalance();
    error InsufficientAllowance();
    error UnsupportedPolicyType();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(string memory name_, string memory symbol_, uint8 decimals_, address owner_) {
        if (owner_ == address(0)) revert ZeroAddress();
        name = name_;
        symbol = symbol_;
        decimals = decimals_;
        owner = owner_;
    }

    function TRANSFER_SENDER_POLICY() external pure returns (bytes32) {
        return B20Constants.TRANSFER_SENDER_POLICY;
    }

    function TRANSFER_RECEIVER_POLICY() external pure returns (bytes32) {
        return B20Constants.TRANSFER_RECEIVER_POLICY;
    }

    function TRANSFER_EXECUTOR_POLICY() external pure returns (bytes32) {
        return B20Constants.TRANSFER_EXECUTOR_POLICY;
    }

    function policyId(bytes32 policyScope) public view returns (uint64) {
        if (!_knownScope(policyScope)) revert UnsupportedPolicyType();
        return _policyId[policyScope];
    }

    function updatePolicy(bytes32 policyScope, uint64 newPolicyId) external onlyOwner {
        if (!_knownScope(policyScope)) revert UnsupportedPolicyType();
        _policyId[policyScope] = newPolicyId;
    }

    function mint(address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        totalSupply += amount;
        balanceOf[to] += amount;
        emit Transfer(address(0), to, amount);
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

    function _transfer(address from, address to, uint256 amount) internal {
        if (from == address(0) || to == address(0)) revert ZeroAddress();
        B20Policy.requireAuthorized(address(this), B20Constants.TRANSFER_SENDER_POLICY, from);
        B20Policy.requireAuthorized(address(this), B20Constants.TRANSFER_RECEIVER_POLICY, to);
        B20Policy.requireAuthorized(address(this), B20Constants.TRANSFER_EXECUTOR_POLICY, msg.sender);
        uint256 bal = balanceOf[from];
        if (bal < amount) revert InsufficientBalance();
        unchecked {
            balanceOf[from] = bal - amount;
            balanceOf[to] += amount;
        }
        emit Transfer(from, to, amount);
    }

    function _knownScope(bytes32 scope) private pure returns (bool) {
        return scope == B20Constants.TRANSFER_SENDER_POLICY || scope == B20Constants.TRANSFER_RECEIVER_POLICY
            || scope == B20Constants.TRANSFER_EXECUTOR_POLICY || scope == B20Constants.MINT_RECEIVER_POLICY
            || scope == B20Constants.SEIZE_EXEMPT_POLICY || scope == B20Constants.SEIZE_RECEIVER_POLICY;
    }
}
