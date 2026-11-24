// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {HaulZapper} from "../src/HaulZapper.sol";
import {HaulFactory} from "../src/HaulFactory.sol";
import {MockDex} from "../src/mocks/MockDex.sol";
import {MockStock} from "../src/mocks/MockStock.sol";
import {ApprovalHelper} from "./Approval.sol";

contract ZapperApprovalTest is Test, ApprovalHelper {
    HaulZapper zapper;
    address haul = address(0xB0B);

    function setUp() public {
        MockStock usdc = new MockStock("USD Coin", "USDC", 6, address(this));
        MockDex dex = new MockDex(address(usdc), address(this));
        HaulFactory factory = new HaulFactory(address(this), address(this));
        zapper = new HaulZapper(address(dex), address(factory));
    }

    function test_rejectsUnsignedMint() public {
        vm.expectRevert(HaulZapper.BadApproval.selector);
        zapper.mintWithUsdc(haul, 1e18, 1e6, block.timestamp + 1 hours, "");
    }

    function test_rejectsWrongSigner() public {
        uint256 deadline = block.timestamp + 1 hours;
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(2, zapper.approvalDigest(address(this), haul, deadline));
        vm.expectRevert(HaulZapper.BadApproval.selector);
        zapper.mintWithUsdc(haul, 1e18, 1e6, deadline, abi.encodePacked(r, s, v));
    }

    function test_approverChangeNeedsDelay() public {
        zapper.proposeApprover(approverAddr());
        vm.expectRevert(HaulZapper.ApproverDelayPending.selector);
        zapper.acceptApprover();
        vm.warp(block.timestamp + zapper.APPROVER_DELAY());
        zapper.acceptApprover();
        assertEq(zapper.approver(), approverAddr());
    }

    function test_validApprovalPassesCheckThenNotHaul() public {
        installApprover(zapper);
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory sig = signMint(zapper, address(this), haul, deadline);
        vm.expectRevert(HaulZapper.NotHaul.selector);
        zapper.mintWithUsdc(haul, 1e18, 1e6, deadline, sig);
    }
}
