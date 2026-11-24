// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title IB20Policy
/// @notice The B20 policy-scope surface (`policyId(bytes32)`).
interface IB20Policy {
    function TRANSFER_SENDER_POLICY() external view returns (bytes32);
    function TRANSFER_RECEIVER_POLICY() external view returns (bytes32);
    function TRANSFER_EXECUTOR_POLICY() external view returns (bytes32);
    function policyId(bytes32 policyScope) external view returns (uint64);
    function updatePolicy(bytes32 policyScope, uint64 newPolicyId) external;
}
