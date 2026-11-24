// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Haul} from "../src/Haul.sol";
import {HaulFactory} from "../src/HaulFactory.sol";
import {HaulZapper} from "../src/HaulZapper.sol";
import {ApprovalHelper} from "./Approval.sol";
import {MockDex} from "../src/mocks/MockDex.sol";
import {MockStock} from "../src/mocks/MockStock.sol";

contract SecurityTest is Test, ApprovalHelper {
    HaulFactory factory;
    MockDex dex;
    HaulZapper zapper;
    MockStock usdc;
    MockStock nvda;
    MockStock aapl;
    MockStock stray;
    address owner = makeAddr("owner");
    address pauser = makeAddr("pauser");
    address platform = makeAddr("platform");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    function setUp() public {
        vm.prank(owner);
        factory = new HaulFactory(owner, platform);

        usdc = new MockStock("USD Coin", "USDC", 6, address(this));
        nvda = new MockStock("NVIDIA", "NVDAc", 8, address(this));
        aapl = new MockStock("Apple", "AAPLc", 8, address(this));
        stray = new MockStock("Stray", "STRAY", 18, address(this));

        dex = new MockDex(address(usdc), address(this));
        zapper = new HaulZapper(address(dex), address(factory));
        installApprover(zapper);
        dex.setPrice(address(nvda), 130_000_000);
        dex.setPrice(address(aapl), 345_000_000);
        nvda.mint(address(dex), 10_000 * 1e8);
        aapl.mint(address(dex), 10_000 * 1e8);
        usdc.mint(bob, 10_000 * 1e6);
        nvda.mint(bob, 10_000 * 1e8);
        aapl.mint(bob, 10_000 * 1e8);

        address[] memory allowed = new address[](2);
        allowed[0] = address(nvda);
        allowed[1] = address(aapl);
        vm.startPrank(owner);
        factory.setAllowedTokens(allowed, true);
        factory.setPauser(pauser);
        vm.stopPrank();
    }

    function _haul() internal returns (Haul) {
        address[] memory t = new address[](2);
        t[0] = address(nvda);
        t[1] = address(aapl);
        uint256[] memory u = new uint256[](2);
        u[0] = 384615;
        u[1] = 72464;
        vm.prank(alice);
        return Haul(factory.createHaul("Duo", "DUO", "Two names.", t, u, 50, 20e18, 3));
    }

    function test_createRevertsIfTokenNotAllowed() public {
        MockStock other = new MockStock("Other", "OTHc", 8, address(this));
        address[] memory t = new address[](2);
        t[0] = address(nvda);
        t[1] = address(other);
        uint256[] memory u = new uint256[](2);
        u[0] = 1;
        u[1] = 1;
        vm.prank(alice);
        vm.expectRevert(HaulFactory.TokenNotAllowed.selector);
        factory.createHaul("X", "X", "", t, u, 50, 0, 1);
    }

    function test_feeCapsEnforced() public {
        vm.prank(owner);
        vm.expectRevert(HaulFactory.InvalidFee.selector);
        factory.setPlatformFeeBps(51);

        address[] memory t = new address[](2);
        t[0] = address(nvda);
        t[1] = address(aapl);
        uint256[] memory u = new uint256[](2);
        u[0] = 1;
        u[1] = 1;
        vm.expectRevert(HaulFactory.InvalidFee.selector);
        factory.createHaul("X", "X", "", t, u, 101, 0, 1);
    }

    function test_pauserCanPauseGloballyAndRedeemStillWorks() public {
        Haul haul = _haul();
        vm.startPrank(bob);
        nvda.approve(address(haul), type(uint256).max);
        aapl.approve(address(haul), type(uint256).max);
        haul.mint(40e18);
        vm.stopPrank();

        vm.prank(pauser);
        factory.setMintingGloballyPaused(true);

        vm.prank(bob);
        vm.expectRevert(Haul.MintingIsPaused.selector);
        haul.mint(20e18);

        (uint256 needed,) = zapper.quoteMint(address(haul), 20e18);
        vm.startPrank(bob);
        usdc.approve(address(zapper), needed);
        vm.expectRevert(HaulZapper.MintingIsPaused.selector);
        zapper.mintWithUsdc(address(haul), 20e18, needed, block.timestamp + 1 hours, signMint(zapper, bob, address(haul), block.timestamp + 1 hours));
        vm.stopPrank();

        uint256 held = haul.balanceOf(bob);
        vm.prank(bob);
        haul.redeem(held);
        assertEq(haul.balanceOf(bob), 0);
    }

    function test_pauserCanPauseOneHaul() public {
        Haul haul = _haul();
        vm.prank(pauser);
        factory.setMintingPaused(address(haul), true);
        vm.prank(bob);
        nvda.approve(address(haul), type(uint256).max);
        vm.prank(bob);
        aapl.approve(address(haul), type(uint256).max);
        vm.prank(bob);
        vm.expectRevert(Haul.MintingIsPaused.selector);
        haul.mint(20e18);
    }

    function test_strangerCannotPause() public {
        Haul haul = _haul();
        vm.prank(bob);
        vm.expectRevert(HaulFactory.NotPauser.selector);
        factory.setMintingPaused(address(haul), true);
        vm.prank(bob);
        vm.expectRevert(HaulFactory.NotPauser.selector);
        factory.setMintingGloballyPaused(true);
    }

    function test_rescueStrayButNotComponent() public {
        Haul haul = _haul();
        stray.mint(address(haul), 1e18);

        vm.prank(bob);
        vm.expectRevert(HaulFactory.NotOwner.selector);
        factory.rescueFromHaul(address(haul), address(stray), bob, 1e18);

        vm.prank(owner);
        vm.expectRevert(Haul.CannotRescueComponent.selector);
        factory.rescueFromHaul(address(haul), address(nvda), owner, 1);

        vm.prank(owner);
        factory.rescueFromHaul(address(haul), address(stray), owner, 1e18);
        assertEq(stray.balanceOf(owner), 1e18);
    }

    function test_metadataLengthCap() public {
        address[] memory t = new address[](2);
        t[0] = address(nvda);
        t[1] = address(aapl);
        uint256[] memory u = new uint256[](2);
        u[0] = 1;
        u[1] = 1;
        vm.prank(alice);
        vm.expectRevert(HaulFactory.InvalidMetadata.selector);
        factory.createHaul("This name is clearly longer than forty characters", "DUO", "", t, u, 50, 0, 1);
    }
}
