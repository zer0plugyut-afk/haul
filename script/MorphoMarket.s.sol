// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {HaulNavOracle} from "../src/morpho/HaulNavOracle.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";

struct MarketParams {
    address loanToken;
    address collateralToken;
    address oracle;
    address irm;
    uint256 lltv;
}

interface IMorpho {
    function createMarket(MarketParams memory marketParams) external;
    function supply(MarketParams memory marketParams, uint256 assets, uint256 shares, address onBehalf, bytes memory data)
        external
        returns (uint256, uint256);
    function supplyCollateral(MarketParams memory marketParams, uint256 assets, address onBehalf, bytes memory data) external;
    function borrow(MarketParams memory marketParams, uint256 assets, uint256 shares, address onBehalf, address receiver)
        external
        returns (uint256, uint256);
}

/// @notice Lists the EVEN haul as collateral on the canonical Morpho Blue deployment on Base Sepolia.
/// @dev Reads PRIVATE_KEY from the environment. Testnet only. Do not hardcode keys or RPC URLs.
contract MorphoMarket is Script {
    address constant MORPHO = 0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb;
    address constant IRM = 0x46415998764C29aB2a25CbeA6254146D50D22687;
    address constant USDC = 0x036CbD53842c5426634e7929541eC2318f3dCF7e;
    address constant DEX = 0xEF22aeA1897b58e64f7d7a198b160ABdEaa7654D;
    address constant EVEN = 0x36392Ec3Eb0C189a02AAD540363b587e96575fDA;
    uint256 constant LLTV = 0.77e18;

    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address me = vm.addr(pk);
        vm.startBroadcast(pk);

        HaulNavOracle oracle = new HaulNavOracle(EVEN, DEX);
        MarketParams memory p = MarketParams(USDC, EVEN, address(oracle), IRM, LLTV);
        IMorpho(MORPHO).createMarket(p);

        IERC20(USDC).approve(MORPHO, 15e6);
        IMorpho(MORPHO).supply(p, 15e6, 0, me, "");

        IERC20(EVEN).approve(MORPHO, 40e18);
        IMorpho(MORPHO).supplyCollateral(p, 40e18, me, "");
        IMorpho(MORPHO).borrow(p, 2e6, 0, me, me);

        vm.stopBroadcast();

        console2.log("Oracle", address(oracle));
        console2.logBytes32(keccak256(abi.encode(p)));
        console2.log("nav per EVEN (usdc 6dp)", oracle.navPerToken());
    }
}
