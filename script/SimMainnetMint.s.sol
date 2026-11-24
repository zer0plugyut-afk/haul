// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";
import {HaulZapper} from "../src/HaulZapper.sol";
import {Haul} from "../src/Haul.sol";

/// @notice Fork-only simulation of a 0.5-haul USDC mint. Do not broadcast.
contract SimMainnetMint is Script {
    address constant USDC = 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913;
    address constant ZAPPER = 0x8869cF717f81c3D42d26ca05A2D70bDFbC78ca1e;
    address constant EVEN = 0x80478A66C9D340B23258233200d60b7C60f91901;

    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        HaulZapper zapper = HaulZapper(ZAPPER);
        (uint256 needed,) = zapper.quoteMint(EVEN, 0.5e18);
        console2.log("quote USDC (6dp)", needed);

        // Use a deep Slipstream USDC pool as the simulated buyer so we do not invent a balance.
        address buyer = 0xd03Bc8C7F2FAedCe2aac81bF0444AEA08Ea06E9b;
        uint256 whaleBal = IERC20(USDC).balanceOf(buyer);
        console2.log("sim buyer USDC (6dp)", whaleBal);
        require(whaleBal >= needed + 1e6, "sim buyer has too little USDC");

        uint256 deadline = block.timestamp + 15 minutes;
        bytes32 digest = zapper.approvalDigest(buyer, EVEN, deadline);
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, digest);
        bytes memory approval = abi.encodePacked(r, s, v);

        uint256 usdcBefore = IERC20(USDC).balanceOf(buyer);
        vm.startPrank(buyer);
        IERC20(USDC).approve(ZAPPER, needed + 1e6);
        (uint256 toUser, uint256 paid) = zapper.mintWithUsdc(EVEN, 0.5e18, needed + 1e6, deadline, approval);
        vm.stopPrank();

        uint256 usdcAfter = IERC20(USDC).balanceOf(buyer);
        uint256 haulBal = Haul(EVEN).balanceOf(buyer);
        console2.log("toUser", toUser);
        console2.log("paid USDC (6dp)", paid);
        console2.log("USDC spent", usdcBefore - usdcAfter);
        console2.log("EVEN balance", haulBal);
        require(toUser > 0, "no haul minted");
        require(haulBal == toUser, "balance mismatch");
        require(paid <= needed + 1e6, "paid over max");
        console2.log("SIM_OK");
    }
}
