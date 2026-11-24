// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title IPolicyRegistry
/// @notice Minimal surface of Base's B20 policy-registry precompile.
interface IPolicyRegistry {
    function isAuthorized(uint64 policyId, address account) external view returns (bool);
    function policyExists(uint64 policyId) external view returns (bool);
}
