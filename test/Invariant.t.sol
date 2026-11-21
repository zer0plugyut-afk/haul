// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {StdInvariant} from "forge-std/StdInvariant.sol";
import {Haul} from "../src/Haul.sol";
import {HaulFactory} from "../src/HaulFactory.sol";
import {MockStock} from "../src/mocks/MockStock.sol";

/// @dev Handler that mints and redeems under a pause/unpause schedule.
contract HaulHandler is Test {
    Haul public haul;
    MockStock public nvda;
    MockStock public aapl;
    address public bob;
    uint256 public mintCount;
    uint256 public redeemCount;

    constructor(Haul haul_, MockStock nvda_, MockStock aapl_, address bob_) {
        haul = haul_;
        nvda = nvda_;
        aapl = aapl_;
        bob = bob_;
    }

    function mint(uint256 raw) external {
        uint256 gross = bound(raw, haul.minMint(), 200e18);
        vm.startPrank(bob);
        nvda.approve(address(haul), type(uint256).max);
        aapl.approve(address(haul), type(uint256).max);
        try haul.mint(gross) {
            mintCount += 1;
        } catch {}
        vm.stopPrank();
    }

    function redeem(uint256 raw) external {
        uint256 bal = haul.balanceOf(bob);
        if (bal == 0) return;
        uint256 amount = bound(raw, 1, bal);
        vm.prank(bob);
        try haul.redeem(amount) {
            redeemCount += 1;
        } catch {}
    }
}

contract HaulInvariant is StdInvariant, Test {
    HaulFactory factory;
    Haul haul;
    MockStock nvda;
    MockStock aapl;
    HaulHandler handler;
    address owner = makeAddr("owner");
    address platform = makeAddr("platform");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    function setUp() public {
        vm.prank(owner);
        factory = new HaulFactory(owner, platform);
        nvda = new MockStock("NVIDIA", "NVDAc", 8, address(this));
        aapl = new MockStock("Apple", "AAPLc", 8, address(this));
        address[] memory t = new address[](2);
        t[0] = address(nvda);
        t[1] = address(aapl);
        vm.prank(owner);
        factory.setAllowedTokens(t, true);
        uint256[] memory u = new uint256[](2);
        u[0] = 384615;
        u[1] = 72464;
        vm.prank(alice);
        haul = Haul(factory.createHaul("Duo", "DUO", "Two names.", t, u, 50, 20e18, 3));
        nvda.mint(bob, 1_000_000_000 * 1e8);
        aapl.mint(bob, 1_000_000_000 * 1e8);
        handler = new HaulHandler(haul, nvda, aapl, bob);
        targetContract(address(handler));
    }

    /// @notice Vault holdings always cover a full redeem of outstanding supply (floor rounding).
    function invariant_backingCoversSupply() public view {
        uint256[] memory owed = haul.proceedsForRedeem(haul.totalSupply());
        assertGe(nvda.balanceOf(address(haul)), owed[0]);
        assertGe(aapl.balanceOf(address(haul)), owed[1]);
    }

    /// @notice ERC-20 balances of holders plus any dust equal total supply? We check bob+alice+platform.
    function invariant_supplyIsSumOfKnownHoldersPlus() public view {
        uint256 accounted = haul.balanceOf(alice) + haul.balanceOf(platform) + haul.balanceOf(bob);
        assertLe(accounted, haul.totalSupply());
        assertEq(accounted, haul.totalSupply());
    }

    /// @notice A full-supply redeem path is solvent even after the factory pauses minting.
    function invariant_redeemPathWhenPaused() public {
        vm.prank(owner);
        factory.setMintingGloballyPaused(true);
        uint256[] memory owed = haul.proceedsForRedeem(haul.totalSupply());
        assertGe(nvda.balanceOf(address(haul)), owed[0]);
        assertGe(aapl.balanceOf(address(haul)), owed[1]);
        vm.prank(owner);
        factory.setMintingGloballyPaused(false);
    }
}
