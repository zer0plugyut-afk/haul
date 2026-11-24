// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Haul} from "../src/Haul.sol";
import {HaulFactory} from "../src/HaulFactory.sol";
import {MockDex} from "../src/mocks/MockDex.sol";
import {MockStock} from "../src/mocks/MockStock.sol";

contract RebalanceTest is Test {
    HaulFactory factory;
    MockDex dex;
    MockStock usdc;
    MockStock nvda;
    MockStock aapl;
    address owner = makeAddr("owner");
    address platform = makeAddr("platform");
    address alice = makeAddr("alice");
    address keeper = makeAddr("keeper");

    uint256 constant NVDA_PRICE = 100_000_000; // $100
    uint256 constant AAPL_PRICE = 100_000_000; // $100
    uint256 constant UNITS = 0.5e8; // $50 of each per haul token

    function setUp() public {
        vm.prank(owner);
        factory = new HaulFactory(owner, platform);

        usdc = new MockStock("USD Coin", "USDC", 6, address(this));
        nvda = new MockStock("NVIDIA", "NVDAc", 8, address(this));
        aapl = new MockStock("Apple", "AAPLc", 8, address(this));
        dex = new MockDex(address(usdc), address(this));
        dex.setPrice(address(nvda), NVDA_PRICE);
        dex.setPrice(address(aapl), AAPL_PRICE);
        nvda.mint(address(dex), 1_000_000 * 1e8);
        aapl.mint(address(dex), 1_000_000 * 1e8);
        usdc.mint(address(dex), 10_000_000 * 1e6);
        nvda.mint(alice, 1_000_000 * 1e8);
        aapl.mint(alice, 1_000_000 * 1e8);

        vm.startPrank(owner);
        address[] memory allowed = new address[](2);
        allowed[0] = address(nvda);
        allowed[1] = address(aapl);
        factory.setAllowedTokens(allowed, true);
        factory.setDex(address(dex));
        vm.stopPrank();
    }

    function _create() internal returns (Haul) {
        address[] memory t = new address[](2);
        t[0] = address(nvda);
        t[1] = address(aapl);
        uint256[] memory u = new uint256[](2);
        u[0] = UNITS;
        u[1] = UNITS;
        uint16[] memory w = new uint16[](2);
        w[0] = 5_000;
        w[1] = 5_000;
        vm.prank(alice);
        return Haul(factory.createHaul("Fifty", "FIF", "Even split.", t, u, w, 500, 50, 20e18, 1));
    }

    function _mint(Haul haul, uint256 gross) internal {
        vm.startPrank(alice);
        nvda.approve(address(haul), type(uint256).max);
        aapl.approve(address(haul), type(uint256).max);
        haul.mint(gross);
        vm.stopPrank();
    }

    function test_storesTargetWeightsAndBand() public {
        Haul haul = _create();
        assertEq(haul.driftBandBps(), 500);
        assertEq(haul.dex(), address(dex));
        uint16[] memory w = haul.targetWeightBps();
        assertEq(w[0], 5_000);
        assertEq(w[1], 5_000);
        assertEq(haul.maxDriftBps(), 0);
        assertFalse(haul.canRebalance());
    }

    function test_rebalanceAfterPriceShock() public {
        Haul haul = _create();
        _mint(haul, 100e18);
        assertFalse(haul.canRebalance());

        dex.setPrice(address(nvda), 200_000_000); // NVDA doubles, weights ~67/33
        assertGe(haul.maxDriftBps(), 500);
        assertTrue(haul.canRebalance());

        uint256 keeperUsdcBefore = usdc.balanceOf(keeper);
        vm.prank(keeper);
        haul.rebalance();

        assertFalse(haul.canRebalance());
        assertLt(uint256(haul.maxDriftBps()), 200); // close to target after trade
        assertGt(usdc.balanceOf(keeper), keeperUsdcBefore);
        assertEq(usdc.balanceOf(address(haul)), 0);
        uint256[] memory units = haul.unitsPerHaul();
        assertGt(units[0], 0);
        assertGt(units[1], 0);
        // NVDA units should have fallen (sold the winner)
        assertLt(units[0], UNITS);
        assertGt(units[1], UNITS);
    }

    function test_revertWhenWithinBand() public {
        Haul haul = _create();
        _mint(haul, 100e18);
        vm.prank(keeper);
        vm.expectRevert(Haul.DriftWithinBand.selector);
        haul.rebalance();
    }

    function test_revertWithoutSupply() public {
        Haul haul = _create();
        vm.prank(keeper);
        vm.expectRevert(Haul.NothingToRebalance.selector);
        haul.rebalance();
    }

    function test_equalWeightCreateHaulStillWorks() public {
        address[] memory t = new address[](2);
        t[0] = address(nvda);
        t[1] = address(aapl);
        uint256[] memory u = new uint256[](2);
        u[0] = UNITS;
        u[1] = UNITS;
        vm.prank(alice);
        Haul haul = Haul(factory.createHaul("Duo", "DUO", "", t, u, 50, 20e18, 3));
        uint16[] memory w = haul.targetWeightBps();
        assertEq(w[0] + w[1], 10_000);
        assertEq(haul.driftBandBps(), 500);
    }
}
