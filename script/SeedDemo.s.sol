// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {Haul} from "../src/Haul.sol";
import {HaulFactory} from "../src/HaulFactory.sol";
import {MockStock} from "../src/mocks/MockStock.sol";

/// @notice Creates a demo "Mag 5" haul and mints a small amount from the deployer.
/// @dev Reads PRIVATE_KEY and existing addresses from the environment. Do not hardcode keys or RPC URLs.
contract SeedDemo is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(pk);
        HaulFactory factory = HaulFactory(vm.envAddress("FACTORY"));
        MockStock aapl = MockStock(vm.envAddress("AAPL"));
        MockStock nvda = MockStock(vm.envAddress("NVDA"));
        MockStock tsla = MockStock(vm.envAddress("TSLA"));
        MockStock msft = MockStock(vm.envAddress("MSFT"));
        MockStock googl = MockStock(vm.envAddress("GOOGL"));

        address[] memory tokens = new address[](5);
        tokens[0] = address(nvda);
        tokens[1] = address(aapl);
        tokens[2] = address(msft);
        tokens[3] = address(googl);
        tokens[4] = address(tsla);

        uint256[] memory units = new uint256[](5);
        // ~$1 of NAV per haul token at 21 Nov 2026 reference prices, 25/25/20/20/10.
        units[0] = 192567;
        units[1] = 72401;
        units[2] = 40883;
        units[3] = 74152;
        units[4] = 28535;

        vm.startBroadcast(pk);
        address haul = factory.createHaul(
            "Mag 5",
            "MAG5",
            "A concentrated mega-cap haul of the names everyone already watches.",
            tokens,
            units,
            50,
            20e18,
            3
        );
        nvda.approve(haul, type(uint256).max);
        aapl.approve(haul, type(uint256).max);
        msft.approve(haul, type(uint256).max);
        googl.approve(haul, type(uint256).max);
        tsla.approve(haul, type(uint256).max);
        Haul(haul).mint(100e18);
        vm.stopBroadcast();

        console2.log("Haul", haul);
        console2.log("deployer", deployer);
    }
}
