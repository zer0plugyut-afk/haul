// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "../interfaces/IERC20.sol";

/// @title Faucet
/// @notice Drips a fixed amount of each mock stock to a caller at most once per cooldown.
contract Faucet {
    address public owner;
    address[] public tokens;
    uint256 public dripAmount;
    uint256 public cooldown;
    mapping(address => uint256) public lastDrip;

    event Dripped(address indexed account, uint256 amount);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    error NotOwner();
    error CooldownActive();
    error TransferFailed();
    error ZeroAddress();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(address owner_, address[] memory tokens_, uint256 dripAmount_, uint256 cooldown_) {
        if (owner_ == address(0)) revert ZeroAddress();
        owner = owner_;
        tokens = tokens_;
        dripAmount = dripAmount_;
        cooldown = cooldown_;
    }

    function tokenList() external view returns (address[] memory) {
        return tokens;
    }

    function drip() external {
        uint256 last = lastDrip[msg.sender];
        if (last != 0 && block.timestamp < last + cooldown) revert CooldownActive();
        lastDrip[msg.sender] = block.timestamp;
        uint256 n = tokens.length;
        for (uint256 i; i < n; ++i) {
            (bool ok, bytes memory data) =
                tokens[i].call(abi.encodeWithSelector(IERC20.transfer.selector, msg.sender, dripAmount));
            if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
        }
        emit Dripped(msg.sender, dripAmount);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }
}
