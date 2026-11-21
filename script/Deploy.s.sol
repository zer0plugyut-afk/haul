// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {HaulFactory} from "../src/HaulFactory.sol";
import {MockStock} from "../src/mocks/MockStock.sol";
import {Faucet} from "../src/mocks/Faucet.sol";

/// @notice Deploys mock B20s, a faucet, and the Haul factory to Base Sepolia.
/// @dev Reads PRIVATE_KEY from the environment. Do not hardcode keys or RPC URLs.
contract Deploy is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(pk);

        vm.startBroadcast(pk);

        MockStock aapl = new MockStock("Apple Inc. (Testnet Mock)", "AAPLc", 8, deployer);
        MockStock nvda = new MockStock("NVIDIA Corp. (Testnet Mock)", "NVDAc", 8, deployer);
        MockStock tsla = new MockStock("Tesla Inc. (Testnet Mock)", "TSLAc", 8, deployer);
        MockStock msft = new MockStock("Microsoft Corp. (Testnet Mock)", "MSFTc", 8, deployer);
        MockStock googl = new MockStock("Alphabet Inc. (Testnet Mock)", "GOOGLc", 8, deployer);

        address[] memory tokens = new address[](5);
        tokens[0] = address(aapl);
        tokens[1] = address(nvda);
        tokens[2] = address(tsla);
        tokens[3] = address(msft);
        tokens[4] = address(googl);

        Faucet faucet = new Faucet(deployer, tokens, 10 * 1e8, 1 days);

        uint256 seed = 100_000 * 1e8;
        aapl.mint(deployer, seed);
        nvda.mint(deployer, seed);
        tsla.mint(deployer, seed);
        msft.mint(deployer, seed);
        googl.mint(deployer, seed);
        aapl.mint(address(faucet), seed);
        nvda.mint(address(faucet), seed);
        tsla.mint(address(faucet), seed);
        msft.mint(address(faucet), seed);
        googl.mint(address(faucet), seed);

        HaulFactory factory = new HaulFactory(deployer, deployer);

        vm.stopBroadcast();

        console2.log("Factory", address(factory));
        console2.log("Faucet", address(faucet));
        console2.log("AAPLc", address(aapl));
        console2.log("NVDAc", address(nvda));
        console2.log("TSLAc", address(tsla));
        console2.log("MSFTc", address(msft));
        console2.log("GOOGLc", address(googl));
        console2.log("deployer", deployer);
    }
}
