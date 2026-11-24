// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {Haul} from "../src/Haul.sol";
import {HaulFactory} from "../src/HaulFactory.sol";
import {HaulZapper} from "../src/HaulZapper.sol";
import {MockDex} from "../src/mocks/MockDex.sol";
import {MockStock} from "../src/mocks/MockStock.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";

/// @notice Deploys a MockDex with sell(), a programmable factory, a zapper, and
///         re-seeds the demo hauls with target weights and a 5% drift band.
/// @dev Reads PRIVATE_KEY from the environment. Reuses existing mock B20s, faucet
///      and Circle USDC. Do not hardcode keys or RPC URLs. Testnet only.
contract DeployProgrammable is Script {
    address constant USDC = 0x036CbD53842c5426634e7929541eC2318f3dCF7e;
    address constant FAUCET = 0x5838c70C76Aa7b8075C3b81F53881458dF354Fd9;
    address constant OLD_DEX = 0x86adc56b9642e0c0830A8266E6F862A557246F29;

    address constant AAPL = 0x589e1fd102b632221a7beD9106c38332860BE511;
    address constant NVDA = 0x9309bc588C1B98b76abD97392462052Fddb6cB3e;
    address constant TSLA = 0xA2F703C583f64D8367fEE29AB008D6c14AF33B38;
    address constant MSFT = 0x767A314A81559c1050eD1C9793fe947Da10980b8;
    address constant GOOGL = 0x7e1d12eEbd08959bA7a3719D9E87D05e19ff464D;
    address constant AMZN = 0x80EFdf9Af8Ec596BD629AC20975c2C198a50621B;
    address constant META = 0x374337D2aD8D3851CdF7Dd95E808143f6C231626;
    address constant MSTR = 0xc2A8208A25d46758bd27B84DEA856F5161225eC1;
    address constant HOOD = 0x0Ab9d0a78bc65a0A1a46303Ea810A7c2BBb060c6;
    address constant CRCL = 0x3F6c1E36fB7Eab8Dd7f669EB8d98B405ca578BB6;
    address constant INTC = 0x1064B838b51FF3b34518004b8bE0f11942e51385;
    address constant AMD = 0x70Bd0310a46eb934a4395572779f8053eb75117d;
    address constant NFLX = 0xB51C78f0f48fb5D8F621fBBdC12162908F04EA5d;
    address constant PLTR = 0x6c0216d6f5868d753Af912175A99738E09c6aB12;
    address constant ORCL = 0xbB063558B15898002F6B6ba81ab611fb99C8C974;
    address constant CRWD = 0x51dE033aEcFB2018b6b397FA049a2bce96E9a6a5;
    address constant JPM = 0x8e685EE8B43efC53D2B7b1336fd0134DA9B1092a;
    address constant SOFI = 0x3f722E8B7f602d393E4B9720B932525f1544BE13;
    address constant AVGO = 0xd34CbCC9b2e4f269719D0ea5E902aa942C4086d1;
    address constant XOM = 0xC036C730C29d3C53862F0796bEA3A9fbf058fE26;

    uint16 constant BAND = 500;

    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(pk);

        address[] memory all = _all();
        vm.startBroadcast(pk);

        MockDex dex = new MockDex(USDC, deployer);
        _fundDex(dex, deployer, all);
        _setPrices(dex, all);

        HaulFactory factory = new HaulFactory(deployer, deployer);
        factory.setDex(address(dex));
        factory.setAllowedTokens(all, true);
        factory.setPauser(deployer);
        HaulZapper zapper = new HaulZapper(address(dex), address(factory));

        _seed(factory);
        address even = _seedEven(factory);
        _proveRebalance(dex, even);

        vm.stopBroadcast();

        console2.log("Factory", address(factory));
        console2.log("Zapper", address(zapper));
        console2.log("Dex", address(dex));
        console2.log("Faucet", FAUCET);
        console2.log("EVEN", even);
        console2.log("deployer", deployer);
    }

    function _all() internal pure returns (address[] memory all) {
        all = new address[](20);
        all[0] = AAPL;
        all[1] = NVDA;
        all[2] = TSLA;
        all[3] = MSFT;
        all[4] = GOOGL;
        all[5] = AMZN;
        all[6] = META;
        all[7] = MSTR;
        all[8] = HOOD;
        all[9] = CRCL;
        all[10] = INTC;
        all[11] = AMD;
        all[12] = NFLX;
        all[13] = PLTR;
        all[14] = ORCL;
        all[15] = CRWD;
        all[16] = JPM;
        all[17] = SOFI;
        all[18] = AVGO;
        all[19] = XOM;
    }

    function _fundDex(MockDex dex, address deployer, address[] memory all) internal {
        for (uint256 i; i < all.length; ++i) {
            MockStock(all[i]).mint(address(dex), 1_000_000 * 1e8);
            MockStock(all[i]).mint(deployer, 50_000 * 1e8);
        }
        // Seed the shop with USDC so rebalance sells can settle. Leave a little in the deployer.
        uint256 bal = IERC20(USDC).balanceOf(deployer);
        uint256 fund = bal > 25e6 ? bal - 25e6 : bal / 2;
        if (fund > 0) {
            IERC20(USDC).transfer(address(dex), fund);
        }
    }

    function _setPrices(MockDex dex, address[] memory all) internal {
        uint256[] memory prices = new uint256[](20);
        prices[0] = 345297697;
        prices[1] = 129824800;
        prices[2] = 350450000;
        prices[3] = 489199000;
        prices[4] = 269715676;
        prices[5] = 250879000;
        prices[6] = 567177920;
        prices[7] = 79370000;
        prices[8] = 62169998;
        prices[9] = 48795000;
        prices[10] = 52915000;
        prices[11] = 424390015;
        prices[12] = 56730000;
        prices[13] = 143490005;
        prices[14] = 101190002;
        prices[15] = 229440002;
        prices[16] = 310529999;
        prices[17] = 12480000;
        prices[18] = 304410004;
        prices[19] = 159990005;
        dex.setPrices(all, prices);
    }

    function _w(uint16 a, uint16 b) internal pure returns (uint16[] memory w) {
        w = new uint16[](2);
        w[0] = a;
        w[1] = b;
    }

    function _w4(uint16 a, uint16 b, uint16 c, uint16 d) internal pure returns (uint16[] memory w) {
        w = new uint16[](4);
        w[0] = a;
        w[1] = b;
        w[2] = c;
        w[3] = d;
    }

    function _w5(uint16 a, uint16 b, uint16 c, uint16 d, uint16 e) internal pure returns (uint16[] memory w) {
        w = new uint16[](5);
        w[0] = a;
        w[1] = b;
        w[2] = c;
        w[3] = d;
        w[4] = e;
    }

    function _w6(uint16 a, uint16 b, uint16 c, uint16 d, uint16 e, uint16 f) internal pure returns (uint16[] memory w) {
        w = new uint16[](6);
        w[0] = a;
        w[1] = b;
        w[2] = c;
        w[3] = d;
        w[4] = e;
        w[5] = f;
    }

    function _create(
        HaulFactory factory,
        string memory name,
        string memory symbol,
        string memory tagline,
        address[] memory tokens,
        uint256[] memory units,
        uint16[] memory weights,
        uint16 fee,
        uint256 minMint,
        uint8 horizon
    ) internal returns (address) {
        return factory.createHaul(name, symbol, tagline, tokens, units, weights, BAND, fee, minMint, horizon);
    }

    function _seed(HaulFactory factory) internal {
        address[] memory t0 = new address[](5);
        uint256[] memory u0 = new uint256[](5);
        t0[0] = NVDA; u0[0] = 192567;
        t0[1] = AAPL; u0[1] = 72401;
        t0[2] = MSFT; u0[2] = 40883;
        t0[3] = GOOGL; u0[3] = 74152;
        t0[4] = TSLA; u0[4] = 28535;
        address mag5 = _create(factory, "Mag 5", "MAG5", "A concentrated mega-cap haul of the names everyone already watches.", t0, u0, _w5(2500, 2500, 2000, 2000, 1000), 50, 20e18, 3);
        _approveAndMint(mag5, t0, 100e18);
        console2.log("MAG5", mag5);

        address[] memory t1 = new address[](6);
        uint256[] memory u1 = new uint256[](6);
        t1[0] = NVDA; u1[0] = 231081;
        t1[1] = AMD; u1[1] = 47126;
        t1[2] = AVGO; u1[2] = 49276;
        t1[3] = PLTR; u1[3] = 104537;
        t1[4] = CRWD; u1[4] = 43584;
        t1[5] = MSFT; u1[5] = 20442;
        address h1 = _create(factory, "AI Picks & Shovels", "SHOVEL", "Chips, cloud and the software that trains the models.", t1, u1, _w6(3000, 2000, 1500, 1500, 1000, 1000), 50, 20e18, 5);
        _approveAndMint(h1, t1, 150e18);
        console2.log("SHOVEL", h1);

        address[] memory t2 = new address[](6);
        uint256[] memory u2 = new uint256[](6);
        t2[0] = AAPL; u2[0] = 57921;
        t2[1] = MSFT; u2[1] = 40883;
        t2[2] = GOOGL; u2[2] = 55614;
        t2[3] = AMZN; u2[3] = 59790;
        t2[4] = META; u2[4] = 26447;
        t2[5] = NFLX; u2[5] = 264410;
        address h2 = _create(factory, "Big Tech", "BIGTECH", "The platforms that already own distribution.", t2, u2, _w6(2000, 2000, 1500, 1500, 1500, 1500), 25, 20e18, 5);
        _approveAndMint(h2, t2, 250e18);
        console2.log("BIGTECH", h2);

        address[] memory t3 = new address[](4);
        uint256[] memory u3 = new uint256[](4);
        t3[0] = TSLA; u3[0] = 114139;
        t3[1] = XOM; u3[1] = 187512;
        t3[2] = AVGO; u3[2] = 49276;
        t3[3] = AMD; u3[3] = 35345;
        address h3 = _create(factory, "EV & Energy", "WATTS", "The power and silicon behind electric transport.", t3, u3, _w4(4000, 3000, 1500, 1500), 75, 20e18, 3);
        _approveAndMint(h3, t3, 80e18);
        console2.log("WATTS", h3);

        address[] memory t4 = new address[](4);
        uint256[] memory u4 = new uint256[](4);
        t4[0] = MSTR; u4[0] = 440973;
        t4[1] = CRCL; u4[1] = 512348;
        t4[2] = HOOD; u4[2] = 402123;
        t4[3] = SOFI; u4[3] = 1201923;
        address h4 = _create(factory, "Crypto Rails", "RAILS", "Treasury, stablecoins and the brokers that onboard the next wave.", t4, u4, _w4(3500, 2500, 2500, 1500), 50, 20e18, 3);
        _approveAndMint(h4, t4, 50e18);
        console2.log("RAILS", h4);

        address[] memory t5 = new address[](5);
        uint256[] memory u5 = new uint256[](5);
        t5[0] = NVDA; u5[0] = 231081;
        t5[1] = AMD; u5[1] = 58908;
        t5[2] = AVGO; u5[2] = 65701;
        t5[3] = INTC; u5[3] = 283473;
        t5[4] = ORCL; u5[4] = 98824;
        address h5 = _create(factory, "Semis", "SEMIS", "A concentrated semiconductor haul, from design to the edge.", t5, u5, _w5(3000, 2500, 2000, 1500, 1000), 0, 20e18, 5);
        _approveAndMint(h5, t5, 180e18);
        console2.log("SEMIS", h5);
    }

    function _seedEven(HaulFactory factory) internal returns (address even) {
        address[] memory t = new address[](2);
        uint256[] memory u = new uint256[](2);
        // $0.50 of each at the listed MockDex prices, so one haul token is ~$1.
        t[0] = NVDA;
        u[0] = 38513; // 0.50 / 129.8248 * 1e8
        t[1] = AAPL;
        u[1] = 14480; // 0.50 / 345.297697 * 1e8
        even = _create(factory, "Even Split", "EVEN", "A two-name haul used to demonstrate public rebalancing.", t, u, _w(5000, 5000), 50, 20e18, 1);
        _approveAndMint(even, t, 80e18);
        console2.log("EVEN seeded", even);
    }

    function _proveRebalance(MockDex dex, address even) internal {
        uint256 original = dex.priceUsdcPerShare(NVDA);
        dex.setPrice(NVDA, original * 2);
        require(Haul(even).canRebalance(), "not drifted");
        Haul(even).rebalance();
        dex.setPrice(NVDA, original);
        console2.log("rebalance proven on EVEN");
    }

    function _approveAndMint(address haul, address[] memory tokens, uint256 gross) internal {
        for (uint256 i; i < tokens.length; ++i) {
            IERC20(tokens[i]).approve(haul, type(uint256).max);
        }
        Haul(haul).mint(gross);
    }
}
