// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Haul} from "../src/Haul.sol";
import {HaulFactory} from "../src/HaulFactory.sol";
import {HaulZapper} from "../src/HaulZapper.sol";
import {ApprovalHelper} from "./Approval.sol";
import {MockDex} from "../src/mocks/MockDex.sol";
import {MockStock} from "../src/mocks/MockStock.sol";

contract MockDexTest is Test, ApprovalHelper {
    HaulFactory factory;
    MockDex dex;
    HaulZapper zapper;
    MockStock usdc;
    MockStock nvda;
    MockStock aapl;
    address owner = makeAddr("owner");
    address platform = makeAddr("platform");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    function setUp() public {
        vm.prank(owner);
        factory = new HaulFactory(owner, platform);

        usdc = new MockStock("USD Coin", "USDC", 6, address(this));
        nvda = new MockStock("NVIDIA", "NVDAc", 8, address(this));
        aapl = new MockStock("Apple", "AAPLc", 8, address(this));

        dex = new MockDex(address(usdc), address(this));
        zapper = new HaulZapper(address(dex), address(factory));
        installApprover(zapper);

        // $130 and $345 per share, USDC 6 decimals
        dex.setPrice(address(nvda), 130_000_000);
        dex.setPrice(address(aapl), 345_000_000);

        nvda.mint(address(dex), 10_000 * 1e8);
        aapl.mint(address(dex), 10_000 * 1e8);
        usdc.mint(bob, 10_000 * 1e6);

        address[] memory allowed = new address[](2);
        allowed[0] = address(nvda);
        allowed[1] = address(aapl);
        vm.prank(owner);
        factory.setAllowedTokens(allowed, true);
    }

    function _haul() internal returns (Haul) {
        address[] memory t = new address[](2);
        t[0] = address(nvda);
        t[1] = address(aapl);
        uint256[] memory u = new uint256[](2);
        u[0] = 384615; // ~0.50 / 130 * 1e8
        u[1] = 72464; // ~0.50 / 345 * 1e8
        vm.prank(alice);
        return Haul(factory.createHaul("Duo", "DUO", "Two names.", t, u, 50, 20e18, 3));
    }

    function test_sellStock() public {
        uint256 amount = 1e8;
        usdc.mint(address(dex), 1_000 * 1e6);
        nvda.mint(bob, amount);
        uint256 expected = dex.quote(address(nvda), amount);
        vm.startPrank(bob);
        nvda.approve(address(dex), amount);
        uint256 paid = dex.sell(address(nvda), amount, expected);
        vm.stopPrank();
        assertEq(paid, expected);
        assertEq(nvda.balanceOf(bob), 0);
        assertEq(usdc.balanceOf(bob), 10_000 * 1e6 + expected);
    }

    function test_quoteAndBuyStock() public {
        uint256 amount = 1e8; // one share
        uint256 cost = dex.quote(address(nvda), amount);
        assertEq(cost, 130_000_000);
        vm.startPrank(bob);
        usdc.approve(address(dex), cost);
        uint256 paid = dex.buy(address(nvda), amount, cost);
        vm.stopPrank();
        assertEq(paid, cost);
        assertEq(nvda.balanceOf(bob), amount);
        assertEq(usdc.balanceOf(address(dex)), cost);
    }

    function test_mintWithUsdcSendsHaulToBuyer() public {
        Haul haul = _haul();
        uint256 gross = 100e18;
        (uint256 needed,) = zapper.quoteMint(address(haul), gross);
        assertGt(needed, 0);

        vm.startPrank(bob);
        usdc.approve(address(zapper), needed);
        (uint256 toUser, uint256 paid) = zapper.mintWithUsdc(address(haul), gross, needed, block.timestamp + 1 hours, signMint(zapper, bob, address(haul), block.timestamp + 1 hours));
        vm.stopPrank();

        assertEq(paid, needed);
        assertEq(toUser, 99.25e18); // 0.5% + 0.25% fees
        assertEq(haul.balanceOf(bob), toUser);
        assertEq(haul.balanceOf(alice), 0.5e18);
        assertEq(haul.balanceOf(platform), 0.25e18);
        assertEq(haul.balanceOf(address(zapper)), 0);
        assertEq(usdc.balanceOf(address(dex)), needed);
    }

    function test_revertSlippage() public {
        Haul haul = _haul();
        (uint256 needed,) = zapper.quoteMint(address(haul), 20e18);
        vm.startPrank(bob);
        usdc.approve(address(zapper), needed);
        vm.expectRevert(HaulZapper.Slippage.selector);
        zapper.mintWithUsdc(address(haul), 20e18, needed - 1, block.timestamp + 1 hours, signMint(zapper, bob, address(haul), block.timestamp + 1 hours));
        vm.stopPrank();
    }

    function test_revertExpiredDeadline() public {
        Haul haul = _haul();
        (uint256 needed,) = zapper.quoteMint(address(haul), 20e18);
        vm.startPrank(bob);
        usdc.approve(address(zapper), needed);
        vm.expectRevert(HaulZapper.Expired.selector);
        zapper.mintWithUsdc(address(haul), 20e18, needed, block.timestamp - 1, signMint(zapper, bob, address(haul), block.timestamp - 1));
        vm.stopPrank();
    }
}
