// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {HaulZapper} from "../src/HaulZapper.sol";

/// @notice Deploys a new geo-approval zapper against the current programmable factory and MockDex.
contract DeployZapper is Script {
    address constant DEX = 0xEF22aeA1897b58e64f7d7a198b160ABdEaa7654D;
    address constant FACTORY = 0x8Fc910d399d53c240307035722416afED2d419CC;

    function run() external {
        vm.startBroadcast();
        HaulZapper zapper = new HaulZapper(DEX, FACTORY);
        vm.stopBroadcast();
        console2.log("Zapper", address(zapper));
        console2.log("Approver", zapper.approver());
    }
}
