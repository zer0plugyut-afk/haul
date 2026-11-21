// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Haul} from "../src/Haul.sol";
import {HaulFactory} from "../src/HaulFactory.sol";
import {MockStock} from "../src/mocks/MockStock.sol";
import {Faucet} from "../src/mocks/Faucet.sol";

contract HaulTest is Test {
    HaulFactory factory;
    MockStock nvda;
    MockStock aapl;
    MockStock tsla;
    address owner = makeAddr("owner");
    address platform = makeAddr("platform");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    // 1e18 haul ~= $1 at creation with these units (prices roughly $130 / $270 / $400).
    uint256 constant NVDA_UNITS = 769230; // 0.50 / 130 * 1e8
    uint256 constant AAPL_UNITS = 111111; // 0.30 / 270 * 1e8
    uint256 constant TSLA_UNITS = 50000; // 0.20 / 400 * 1e8
    uint256 constant MIN_MINT = 20e18;

    function setUp() public {
        vm.prank(owner);
        factory = new HaulFactory(owner, platform);

        nvda = new MockStock("NVIDIA Corp. (Testnet Mock)", "NVDAc", 8, address(this));
        aapl = new MockStock("Apple Inc. (Testnet Mock)", "AAPLc", 8, address(this));
        tsla = new MockStock("Tesla Inc. (Testnet Mock)", "TSLAc", 8, address(this));

        nvda.mint(alice, 10_000 * 1e8);
        aapl.mint(alice, 10_000 * 1e8);
        tsla.mint(alice, 10_000 * 1e8);
        nvda.mint(bob, 10_000 * 1e8);
        aapl.mint(bob, 10_000 * 1e8);
        tsla.mint(bob, 10_000 * 1e8);

        vm.prank(owner);
        factory.setAllowedTokens(_tokens(), true);
    }

    function _tokens() internal view returns (address[] memory t) {
        t = new address[](3);
        t[0] = address(nvda);
        t[1] = address(aapl);
        t[2] = address(tsla);
    }

    function _units() internal pure returns (uint256[] memory u) {
        u = new uint256[](3);
        u[0] = NVDA_UNITS;
        u[1] = AAPL_UNITS;
        u[2] = TSLA_UNITS;
    }

    function _create(address creator) internal returns (Haul haul) {
        vm.prank(creator);
        address h = factory.createHaul("Mag 3", "MAG3", "A concentrated mega-cap haul.", _tokens(), _units(), 50, MIN_MINT, 3);
        haul = Haul(h);
    }

    function _approve(address who, Haul haul) internal {
        vm.startPrank(who);
        nvda.approve(address(haul), type(uint256).max);
        aapl.approve(address(haul), type(uint256).max);
        tsla.approve(address(haul), type(uint256).max);
        vm.stopPrank();
    }

    function test_createStoresComponentsAndFees() public {
        Haul haul = _create(alice);
        assertEq(haul.name(), "Mag 3");
        assertEq(haul.symbol(), "MAG3");
        assertEq(haul.creator(), alice);
        assertEq(haul.creatorFeeBps(), 50);
        assertEq(haul.platformFeeBps(), 25);
        assertEq(haul.minMint(), MIN_MINT);
        assertEq(haul.horizonYears(), 3);
        assertEq(haul.componentCount(), 3);
        (address[] memory t, uint256[] memory u) = haul.components();
        assertEq(t[0], address(nvda));
        assertEq(u[1], AAPL_UNITS);
        assertTrue(factory.isHaul(address(haul)));
        assertEq(factory.haulCount(), 1);
        assertEq(factory.creatorHauls(alice)[0], address(haul));
    }

    function test_mintSplitsFeesAndLocksComponents() public {
        Haul haul = _create(alice);
        _approve(bob, haul);

        uint256 gross = 100e18;
        (uint256 toUser, uint256 creatorFee, uint256 platformFee, uint256[] memory needed) = haul.previewMint(gross);
        assertEq(creatorFee, 0.5e18);
        assertEq(platformFee, 0.25e18);
        assertEq(toUser, 99.25e18);

        uint256 nvdaBefore = nvda.balanceOf(bob);
        vm.prank(bob);
        uint256 received = haul.mint(gross);

        assertEq(received, toUser);
        assertEq(haul.balanceOf(bob), toUser);
        assertEq(haul.balanceOf(alice), creatorFee);
        assertEq(haul.balanceOf(platform), platformFee);
        assertEq(haul.totalSupply(), gross);
        assertEq(nvda.balanceOf(address(haul)), needed[0]);
        assertEq(aapl.balanceOf(address(haul)), needed[1]);
        assertEq(tsla.balanceOf(address(haul)), needed[2]);
        assertEq(nvda.balanceOf(bob), nvdaBefore - needed[0]);
        assertEq(haul.holderCount(), 3);
    }

    function test_redeemReturnsComponentsAndIsFree() public {
        Haul haul = _create(alice);
        _approve(bob, haul);
        vm.prank(bob);
        haul.mint(100e18);

        uint256 bobHaul = haul.balanceOf(bob);
        uint256[] memory proceeds = haul.proceedsForRedeem(bobHaul);
        uint256 nvdaBefore = nvda.balanceOf(bob);

        vm.prank(bob);
        haul.redeem(bobHaul);

        assertEq(haul.balanceOf(bob), 0);
        assertEq(nvda.balanceOf(bob), nvdaBefore + proceeds[0]);
        // Fees stay outstanding and remain fully backed by leftover components.
        assertEq(haul.totalSupply(), 0.75e18);
        // Vault must still cover remaining supply (floor/ceil dust may leave a little extra).
        uint256[] memory owed = haul.proceedsForRedeem(haul.totalSupply());
        assertGe(nvda.balanceOf(address(haul)), owed[0]);
        assertGe(aapl.balanceOf(address(haul)), owed[1]);
        assertGe(tsla.balanceOf(address(haul)), owed[2]);
    }

    function test_fullRedeemByAllHoldersDrainsAlmostAll() public {
        Haul haul = _create(alice);
        _approve(bob, haul);
        vm.prank(bob);
        haul.mint(100e18);

        uint256 bobAmt = haul.balanceOf(bob);
        uint256 aliceAmt = haul.balanceOf(alice);
        uint256 platAmt = haul.balanceOf(platform);
        vm.prank(bob);
        haul.redeem(bobAmt);
        vm.prank(alice);
        haul.redeem(aliceAmt);
        vm.prank(platform);
        haul.redeem(platAmt);

        assertEq(haul.totalSupply(), 0);
        // Ceil-on-mint / floor-on-redeem may leave at most a few raw units of dust.
        assertLt(nvda.balanceOf(address(haul)), 10);
        assertLt(aapl.balanceOf(address(haul)), 10);
        assertLt(tsla.balanceOf(address(haul)), 10);
    }

    function test_pauseBlocksMintButNotRedeem() public {
        Haul haul = _create(alice);
        _approve(bob, haul);
        vm.prank(bob);
        haul.mint(100e18);

        vm.prank(owner);
        factory.setMintingPaused(address(haul), true);

        vm.prank(bob);
        vm.expectRevert(Haul.MintingIsPaused.selector);
        haul.mint(20e18);

        uint256 held = haul.balanceOf(bob);
        vm.prank(bob);
        haul.redeem(held);
        assertEq(haul.balanceOf(bob), 0);
    }

    function test_revertBelowMinMint() public {
        Haul haul = _create(alice);
        _approve(bob, haul);
        vm.prank(bob);
        vm.expectRevert(Haul.BelowMinMint.selector);
        haul.mint(19e18);
    }

    function test_revertInvalidCreate() public {
        address[] memory one = new address[](1);
        one[0] = address(nvda);
        uint256[] memory oneU = new uint256[](1);
        oneU[0] = 1;
        vm.prank(alice);
        vm.expectRevert(HaulFactory.InvalidComponents.selector);
        factory.createHaul("X", "X", "", one, oneU, 50, 0, 1);

        address[] memory dup = _tokens();
        dup[2] = address(nvda);
        vm.prank(alice);
        vm.expectRevert(HaulFactory.DuplicateToken.selector);
        factory.createHaul("X", "X", "", dup, _units(), 50, 0, 1);

        vm.prank(alice);
        vm.expectRevert(HaulFactory.InvalidFee.selector);
        factory.createHaul("X", "X", "", _tokens(), _units(), 101, 0, 1);

        vm.prank(alice);
        vm.expectRevert(HaulFactory.InvalidHorizon.selector);
        factory.createHaul("X", "X", "", _tokens(), _units(), 50, 0, 2);
    }

    function test_onlyFactoryPausesAndOwnerCannotSweep() public {
        Haul haul = _create(alice);
        vm.prank(alice);
        vm.expectRevert(Haul.NotFactory.selector);
        haul.setMintingPaused(true);

        vm.prank(owner);
        vm.expectRevert(HaulFactory.NotHaul.selector);
        factory.setMintingPaused(address(nvda), true);

        // Backing components cannot be rescued, even by the owner.
        vm.prank(owner);
        vm.expectRevert(Haul.CannotRescueComponent.selector);
        factory.rescueFromHaul(address(haul), address(nvda), owner, 1);
    }

    function test_platformFeeFrozenAtCreation() public {
        Haul haul = _create(alice);
        vm.prank(owner);
        factory.setPlatformFeeBps(50);
        assertEq(haul.platformFeeBps(), 25);

        vm.prank(alice);
        address h2 = factory.createHaul("Later", "LAT", "", _tokens(), _units(), 50, MIN_MINT, 1);
        assertEq(Haul(h2).platformFeeBps(), 50);
    }

    function test_transferUpdatesHolderCount() public {
        Haul haul = _create(alice);
        _approve(bob, haul);
        vm.prank(bob);
        haul.mint(100e18);
        // bob, alice (creator fee), platform
        assertEq(haul.holderCount(), 3);

        vm.prank(bob);
        haul.transfer(alice, 1e18);
        // still 3 holders
        assertEq(haul.holderCount(), 3);

        address carol = makeAddr("carol");
        vm.prank(bob);
        haul.transfer(carol, 1e18);
        assertEq(haul.holderCount(), 4);

        vm.prank(carol);
        haul.transfer(bob, 1e18);
        assertEq(haul.holderCount(), 3);
    }

    function test_faucetDripsOncePerCooldown() public {
        address[] memory t = _tokens();
        Faucet faucet = new Faucet(address(this), t, 10 * 1e8, 1 days);
        nvda.mint(address(faucet), 1_000 * 1e8);
        aapl.mint(address(faucet), 1_000 * 1e8);
        tsla.mint(address(faucet), 1_000 * 1e8);

        vm.prank(alice);
        faucet.drip();
        // alice already had 10_000
        assertEq(nvda.balanceOf(alice), 10_010 * 1e8);

        vm.prank(alice);
        vm.expectRevert(Faucet.CooldownActive.selector);
        faucet.drip();

        vm.warp(block.timestamp + 1 days);
        vm.prank(alice);
        faucet.drip();
        assertEq(nvda.balanceOf(alice), 10_020 * 1e8);
    }

    function test_vaultStaysSolventOnOddAmounts(uint96 raw) public {
        uint256 gross = bound(uint256(raw), MIN_MINT, 5_000e18);
        Haul haul = _create(alice);
        _approve(bob, haul);
        // Give bob a huge inventory so the fuzz amount always clears.
        nvda.mint(bob, 1_000_000 * 1e8);
        aapl.mint(bob, 1_000_000 * 1e8);
        tsla.mint(bob, 1_000_000 * 1e8);

        vm.prank(bob);
        haul.mint(gross);

        uint256 redeemAmt = haul.balanceOf(bob) / 2;
        if (redeemAmt > 0) {
            vm.prank(bob);
            haul.redeem(redeemAmt);
        }

        uint256[] memory owed = haul.proceedsForRedeem(haul.totalSupply());
        assertGe(nvda.balanceOf(address(haul)), owed[0]);
        assertGe(aapl.balanceOf(address(haul)), owed[1]);
        assertGe(tsla.balanceOf(address(haul)), owed[2]);
    }
}
