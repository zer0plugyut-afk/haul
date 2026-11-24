// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {HaulZapper} from "../src/HaulZapper.sol";
import {Test} from "forge-std/Test.sol";

/// @dev Shared EIP-712 signer for zapper tests. Uses anvil key 1 as the approver.
abstract contract ApprovalHelper is Test {
    uint256 internal constant APPROVER_PK = 1;

    function approverAddr() internal pure returns (address) {
        return vm.addr(APPROVER_PK);
    }

    function installApprover(HaulZapper zapper) internal {
        zapper.proposeApprover(approverAddr());
        vm.warp(block.timestamp + zapper.APPROVER_DELAY());
        zapper.acceptApprover();
    }

    function signMint(HaulZapper zapper, address buyer, address haul, uint256 deadline)
        internal
        view
        returns (bytes memory)
    {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(APPROVER_PK, zapper.approvalDigest(buyer, haul, deadline));
        return abi.encodePacked(r, s, v);
    }
}
