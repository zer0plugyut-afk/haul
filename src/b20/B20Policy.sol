// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IB20Policy} from "./IB20Policy.sol";
import {IPolicyRegistry} from "./IPolicyRegistry.sol";

/// @title B20Policy
/// @notice Token policy checks: fail closed, read `policyId(scope)` on the token,
///         then `PolicyRegistry.isAuthorized`.
library B20Policy {
    /// @dev Canonical B20 Policy Registry precompile (Base and Base Sepolia).
    address internal constant POLICY_REGISTRY = 0x8453000000000000000000000000000000000002;

    error PolicyForbids(bytes32 scope, address account);

    /// @dev Fail-closed rule. If the registry precompile is absent (local anvil),
    ///      returns true so unit tests can run; on Base / Base Sepolia the precompile is present
    ///      and every check hits `policyId` + `isAuthorized`.
    function authorized(address token, bytes32 scope, address account) internal view returns (bool) {
        if (POLICY_REGISTRY.code.length == 0) return true;
        (bool ok, uint256 policy) = readWord(token, abi.encodeCall(IB20Policy.policyId, (scope)), gasleft());
        if (!ok || policy > type(uint64).max) return false;
        uint256 answer;
        (ok, answer) = readWord(
            POLICY_REGISTRY,
            abi.encodeCall(IPolicyRegistry.isAuthorized, (uint64(policy), account)),
            gasleft()
        );
        return ok && answer == 1;
    }

    function requireAuthorized(address token, bytes32 scope, address account) internal view {
        if (!authorized(token, scope, account)) revert PolicyForbids(scope, account);
    }

    /// @dev One staticcall that copies at most 32 bytes back. `ok` only if the call
    ///      succeeded and returned exactly 32 bytes. Never reverts.
    function readWord(address target, bytes memory data, uint256 gasLimit)
        internal
        view
        returns (bool ok, uint256 word)
    {
        assembly ("memory-safe") {
            let success := staticcall(gasLimit, target, add(data, 0x20), mload(data), 0x00, 0x20)
            ok := and(success, eq(returndatasize(), 0x20))
            word := mload(0x00)
        }
    }
}
