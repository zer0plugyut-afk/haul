// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {HaulFactory} from "../src/HaulFactory.sol";
import {HaulZapper} from "../src/HaulZapper.sol";
import {AerodromeDex} from "../src/dex/AerodromeDex.sol";

/// @notice Lean Base mainnet deploy: Aerodrome adapter, factory, zapper, and six official-B20 hauls.
/// @dev Reads PRIVATE_KEY from the environment. Stops if the deployer would drop below a 0.0005 ETH reserve.
contract DeployMainnet is Script {
    address constant USDC = 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913;
    address constant ROUTER = 0x698Cb2b6dd822994581fEa6eA4Fc755d1363A92F;

    address constant AAPL = 0xb200000000000000000000C2e324d24d7eEcd1fb;
    address constant NVDA = 0xb20000000000000000000078ee7ce2fE4908108C;
    address constant AMZN = 0xb200000000000000000000d9192b6B456483C2E8;
    address constant GOOGL = 0xb2000000000000000000002D0BA3164cc74f58B7;
    address constant MSFT = 0xB200000000000000000000Ab99cFa739E253872B;
    address constant TSLA = 0xb2000000000000000000001e800a7f5189430cD0;
    address constant META = 0xb2000000000000000000008bC8786B856E61707C;
    address constant NFLX = 0xb20000000000000000000058B8c947e44011dFE6;
    address constant MSTR = 0xb2000000000000000000004884b426556b92883d;
    address constant ORCL = 0xb200000000000000000000347AFbA223D7B6b63C;
    address constant AVGO = 0xB200000000000000000000Fc737aeA6196aB5a4c;

    address constant POOL_AAPL = 0xA3b1E3f9747065e2073722Ff4c9027d3eA4994F0;
    address constant POOL_NVDA = 0x853F5f1B92b16714Fe6CDA67CAad0856B83C7ab9;
    address constant POOL_AMZN = 0xd03Bc8C7F2FAedCe2aac81bF0444AEA08Ea06E9b;
    address constant POOL_GOOGL = 0xB1987CAD1682841b4b641d50E520777eC5Ab5542;
    address constant POOL_MSFT = 0x7103eB3c9590d1281f7dc03b2A9EE27C39dF5D54;
    address constant POOL_TSLA = 0x469337fDcc5E8f38e2E4B670B04F57865D13a7BB;
    address constant POOL_META = 0xEAF57753BC382E0324a1D43F72E7027705a2273E;
    address constant POOL_NFLX = 0xD04b3D91f370Cd080cB4e809C22DB0f5F9882173;
    address constant POOL_MSTR = 0x8b27f626ab668197000BC722A1012022CAeD10E2;
    address constant POOL_ORCL = 0xeaCb32CA34Df9c7Df14dFcb689A0D08A7f2706B6;
    address constant POOL_AVGO = 0xBd4Dece7A36BF778f4B6bde86a39fCB7A72dEcAe;

    uint256 constant MIN_MINT = 0.5e18;
    uint16 constant BAND = 500;
    uint256 constant SHARE = 1e8;
    uint256 constant RESERVE = 0.0005 ether;

    uint256 internal pk;
    address internal me;
    AerodromeDex internal shop;
    HaulFactory internal factory;

    function run() external {
        pk = vm.envUint("PRIVATE_KEY");
        me = vm.addr(pk);
        require(me == 0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad, "unexpected deployer");

        _requireFunds("AerodromeDex");
        vm.startBroadcast(pk);
        shop = new AerodromeDex(USDC, ROUTER, me);
        shop.setPool(AAPL, POOL_AAPL);
        shop.setPool(NVDA, POOL_NVDA);
        shop.setPool(AMZN, POOL_AMZN);
        shop.setPool(GOOGL, POOL_GOOGL);
        shop.setPool(MSFT, POOL_MSFT);
        shop.setPool(TSLA, POOL_TSLA);
        shop.setPool(META, POOL_META);
        shop.setPool(NFLX, POOL_NFLX);
        shop.setPool(MSTR, POOL_MSTR);
        shop.setPool(ORCL, POOL_ORCL);
        shop.setPool(AVGO, POOL_AVGO);
        vm.stopBroadcast();
        console2.log("AerodromeDex", address(shop));
        console2.log("ETH left", me.balance);

        address[] memory allowed = new address[](11);
        allowed[0] = AAPL;
        allowed[1] = NVDA;
        allowed[2] = AMZN;
        allowed[3] = GOOGL;
        allowed[4] = MSFT;
        allowed[5] = TSLA;
        allowed[6] = META;
        allowed[7] = NFLX;
        allowed[8] = MSTR;
        allowed[9] = ORCL;
        allowed[10] = AVGO;

        _requireFunds("HaulFactory");
        vm.startBroadcast(pk);
        factory = new HaulFactory(me, me);
        factory.setDex(address(shop));
        factory.setAllowedTokens(allowed, true);
        vm.stopBroadcast();
        console2.log("Factory", address(factory));
        console2.log("HaulDeployer", factory.haulDeployer());
        console2.log("ETH left", me.balance);

        _requireFunds("HaulZapper");
        vm.startBroadcast(pk);
        HaulZapper zapper = new HaulZapper(address(shop), address(factory));
        vm.stopBroadcast();
        console2.log("Zapper", address(zapper));
        console2.log("Approver", zapper.approver());
        console2.log("ETH left", me.balance);

        _requireFunds("EVEN");
        address even = _create(
            "Even Split",
            "EVEN",
            "A two-name haul of NVIDIA and Apple, held fifty-fifty.",
            _tokens2(NVDA, AAPL),
            _bps2(5000, 5000),
            50,
            1
        );
        console2.log("EVEN", even);
        console2.log("ETH left", me.balance);

        _requireFunds("CLOUD");
        address cloud = _create(
            "Cloud Cart",
            "CLOUD",
            "A two-name haul of Amazon and Alphabet, held fifty-fifty.",
            _tokens2(AMZN, GOOGL),
            _bps2(5000, 5000),
            50,
            3
        );
        console2.log("CLOUD", cloud);
        console2.log("ETH left", me.balance);

        _requireFunds("MAG5");
        address mag5 = _create(
            "Mag 5",
            "MAG5",
            "The five names that already run the tape, held in one haul.",
            _tokens5(NVDA, AAPL, MSFT, GOOGL, TSLA),
            _bps5(2500, 2500, 2000, 2000, 1000),
            50,
            3
        );
        console2.log("MAG5", mag5);
        console2.log("ETH left", me.balance);

        _requireFunds("BIGTECH");
        address big = _create(
            "Big Tech",
            "BIGTECH",
            "A six-name haul of the platforms that already own distribution.",
            _tokens6(AAPL, MSFT, GOOGL, AMZN, META, NFLX),
            _bps6(2000, 2000, 1500, 1500, 1500, 1500),
            25,
            5
        );
        console2.log("BIGTECH", big);
        console2.log("ETH left", me.balance);

        _requireFunds("RAILS");
        address rails = _create(
            "Crypto Rails",
            "RAILS",
            "A high-beta haul of Strategy and Tesla, held fifty-fifty.",
            _tokens2(MSTR, TSLA),
            _bps2(5000, 5000),
            50,
            3
        );
        console2.log("RAILS", rails);
        console2.log("ETH left", me.balance);

        _requireFunds("SEMIS");
        address semis = _create(
            "Semis",
            "SEMIS",
            "A concentrated semiconductor haul, from design to the edge.",
            _tokens3(NVDA, ORCL, AVGO),
            _bps3(4000, 3500, 2500),
            0,
            5
        );
        console2.log("SEMIS", semis);
        console2.log("ETH left", me.balance);
        console2.log("USDC", USDC);
        console2.log("Router", ROUTER);
        console2.log("deployer", me);
    }

    function _create(
        string memory name,
        string memory symbol,
        string memory tagline,
        address[] memory tokens,
        uint16[] memory weights,
        uint16 feeBps,
        uint8 horizon
    ) internal returns (address haul) {
        uint256[] memory units = new uint256[](tokens.length);
        uint256 nav;
        for (uint256 i; i < tokens.length; ++i) {
            uint256 price = shop.priceUsdcPerShare(tokens[i]);
            require(price > 1e6, "bad mid price");
            uint256 usdcSlice = (uint256(weights[i]) * 1e6) / 10_000;
            units[i] = (usdcSlice * SHARE) / price;
            require(units[i] > 0, "zero units");
            nav += usdcSlice;
        }
        require(nav == 1e6, "weights must make $1");
        vm.startBroadcast(pk);
        haul = factory.createHaul(name, symbol, tagline, tokens, units, weights, BAND, feeBps, MIN_MINT, horizon);
        vm.stopBroadcast();
    }

    function _requireFunds(string memory step) internal view {
        console2.log("check ETH before", step);
        console2.log("balance", me.balance);
        uint256 gp = block.basefee + 0.02 gwei;
        if (gp < 0.02 gwei) gp = 0.02 gwei;
        uint256 need = 7_000_000 * gp * 3;
        require(me.balance >= RESERVE + need, "insufficient ETH (reserve)");
    }

    function _tokens2(address a, address b) internal pure returns (address[] memory t) {
        t = new address[](2);
        t[0] = a;
        t[1] = b;
    }

    function _tokens3(address a, address b, address c) internal pure returns (address[] memory t) {
        t = new address[](3);
        t[0] = a;
        t[1] = b;
        t[2] = c;
    }

    function _tokens5(address a, address b, address c, address d, address e) internal pure returns (address[] memory t) {
        t = new address[](5);
        t[0] = a;
        t[1] = b;
        t[2] = c;
        t[3] = d;
        t[4] = e;
    }

    function _tokens6(address a, address b, address c, address d, address e, address f)
        internal
        pure
        returns (address[] memory t)
    {
        t = new address[](6);
        t[0] = a;
        t[1] = b;
        t[2] = c;
        t[3] = d;
        t[4] = e;
        t[5] = f;
    }

    function _bps2(uint16 a, uint16 b) internal pure returns (uint16[] memory w) {
        w = new uint16[](2);
        w[0] = a;
        w[1] = b;
    }

    function _bps3(uint16 a, uint16 b, uint16 c) internal pure returns (uint16[] memory w) {
        w = new uint16[](3);
        w[0] = a;
        w[1] = b;
        w[2] = c;
    }

    function _bps5(uint16 a, uint16 b, uint16 c, uint16 d, uint16 e) internal pure returns (uint16[] memory w) {
        w = new uint16[](5);
        w[0] = a;
        w[1] = b;
        w[2] = c;
        w[3] = d;
        w[4] = e;
    }

    function _bps6(uint16 a, uint16 b, uint16 c, uint16 d, uint16 e, uint16 f) internal pure returns (uint16[] memory w) {
        w = new uint16[](6);
        w[0] = a;
        w[1] = b;
        w[2] = c;
        w[3] = d;
        w[4] = e;
        w[5] = f;
    }
}
