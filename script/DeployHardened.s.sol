// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {Haul} from "../src/Haul.sol";
import {HaulFactory} from "../src/HaulFactory.sol";
import {HaulZapper} from "../src/HaulZapper.sol";
import {MockStock} from "../src/mocks/MockStock.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";

/// @notice Deploys the hardened factory and zapper on Base Sepolia, allowlists the
///         existing mock B20s, and re-seeds the six demo hauls.
/// @dev Reads PRIVATE_KEY from the environment. Reuses existing mocks, faucet and MockDex.
///      Do not hardcode keys or RPC URLs. Do not deploy to mainnet from this script.
contract DeployHardened is Script {
    address constant USDC = 0x036CbD53842c5426634e7929541eC2318f3dCF7e;
    address constant DEX = 0x86adc56b9642e0c0830A8266E6F862A557246F29;
    address constant FAUCET = 0x5838c70C76Aa7b8075C3b81F53881458dF354Fd9;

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

    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(pk);

        address[] memory all = new address[](20);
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

        MockStock[20] memory stocks;
        for (uint256 i; i < 20; ++i) {
            stocks[i] = MockStock(all[i]);
        }

        vm.startBroadcast(pk);

        HaulFactory factory = new HaulFactory(deployer, deployer);
        factory.setAllowedTokens(all, true);
        factory.setPauser(deployer);
        HaulZapper zapper = new HaulZapper(DEX, address(factory));
        _seed(factory, deployer, stocks);

        vm.stopBroadcast();

        console2.log("Factory", address(factory));
        console2.log("Zapper", address(zapper));
        console2.log("Dex", DEX);
        console2.log("Faucet", FAUCET);
        console2.log("deployer", deployer);
    }

    function _seedMag5(HaulFactory factory) internal {
        address[] memory t = new address[](5);
        t[0] = NVDA;
        t[1] = AAPL;
        t[2] = MSFT;
        t[3] = GOOGL;
        t[4] = TSLA;
        uint256[] memory u = new uint256[](5);
        u[0] = 192567;
        u[1] = 72401;
        u[2] = 40883;
        u[3] = 74152;
        u[4] = 28535;
        address h = factory.createHaul(
            "Mag 5",
            "MAG5",
            "A concentrated mega-cap haul of the names everyone already watches.",
            t,
            u,
            50,
            20e18,
            3
        );
        _approveAndMint(h, t, 100e18);
        console2.log("MAG5", h);
    }

    function _seed(HaulFactory factory, address deployer, MockStock[20] memory s) internal {
        // indices: 0 AAPL 1 NVDA 2 TSLA 3 MSFT 4 GOOGL 5 AMZN 6 META 7 MSTR 8 HOOD 9 CRCL
        // 10 INTC 11 AMD 12 NFLX 13 PLTR 14 ORCL 15 CRWD 16 JPM 17 SOFI 18 AVGO 19 XOM

        _seedMag5(factory);

        // AI Picks & Shovels — 150 haul tokens, 0.5% fee, 5Y
        address[] memory t1 = new address[](6);
        uint256[] memory u1 = new uint256[](6);
        t1[0] = address(s[1]); u1[0] = 231081; // NVDA 30
        t1[1] = address(s[11]); u1[1] = 47126; // AMD 20
        t1[2] = address(s[18]); u1[2] = 49276; // AVGO 15
        t1[3] = address(s[13]); u1[3] = 104537; // PLTR 15
        t1[4] = address(s[15]); u1[4] = 43584; // CRWD 10
        t1[5] = address(s[3]); u1[5] = 20442; // MSFT 10
        address h1 = factory.createHaul(
            "AI Picks & Shovels",
            "SHOVEL",
            "Chips, cloud and the software that trains the models.",
            t1,
            u1,
            50,
            20e18,
            5
        );
        _approveAndMint(h1, t1, 150e18);

        // Big Tech — 250, 0.25% fee, 5Y
        address[] memory t2 = new address[](6);
        uint256[] memory u2 = new uint256[](6);
        t2[0] = address(s[0]); u2[0] = 57921; // AAPL 20
        t2[1] = address(s[3]); u2[1] = 40883; // MSFT 20
        t2[2] = address(s[4]); u2[2] = 55614; // GOOGL 15
        t2[3] = address(s[5]); u2[3] = 59790; // AMZN 15
        t2[4] = address(s[6]); u2[4] = 26447; // META 15
        t2[5] = address(s[12]); u2[5] = 264410; // NFLX 15
        address h2 = factory.createHaul(
            "Big Tech",
            "BIGTECH",
            "The platforms that already own distribution.",
            t2,
            u2,
            25,
            20e18,
            5
        );
        _approveAndMint(h2, t2, 250e18);

        // EV & Energy — 80, 0.75% fee, 3Y
        address[] memory t3 = new address[](4);
        uint256[] memory u3 = new uint256[](4);
        t3[0] = address(s[2]); u3[0] = 114139; // TSLA 40
        t3[1] = address(s[19]); u3[1] = 187512; // XOM 30
        t3[2] = address(s[18]); u3[2] = 49276; // AVGO 15
        t3[3] = address(s[11]); u3[3] = 35345; // AMD 15
        address h3 = factory.createHaul(
            "EV & Energy",
            "WATTS",
            "The power and silicon behind electric transport.",
            t3,
            u3,
            75,
            20e18,
            3
        );
        _approveAndMint(h3, t3, 80e18);

        // Crypto Rails — 50, 0.5% fee, 3Y
        address[] memory t4 = new address[](4);
        uint256[] memory u4 = new uint256[](4);
        t4[0] = address(s[7]); u4[0] = 440973; // MSTR 35
        t4[1] = address(s[9]); u4[1] = 512348; // CRCL 25
        t4[2] = address(s[8]); u4[2] = 402123; // HOOD 25
        t4[3] = address(s[17]); u4[3] = 1201923; // SOFI 15
        address h4 = factory.createHaul(
            "Crypto Rails",
            "RAILS",
            "Treasury, stablecoins and the brokers that onboard the next wave.",
            t4,
            u4,
            50,
            20e18,
            3
        );
        _approveAndMint(h4, t4, 50e18);

        // Semis — 180, 0% fee, 5Y
        address[] memory t5 = new address[](5);
        uint256[] memory u5 = new uint256[](5);
        t5[0] = address(s[1]); u5[0] = 231081; // NVDA 30
        t5[1] = address(s[11]); u5[1] = 58908; // AMD 25
        t5[2] = address(s[18]); u5[2] = 65701; // AVGO 20
        t5[3] = address(s[10]); u5[3] = 283473; // INTC 15
        t5[4] = address(s[14]); u5[4] = 98824; // ORCL 10
        address h5 = factory.createHaul(
            "Semis",
            "SEMIS",
            "A concentrated semiconductor haul, from design to the edge.",
            t5,
            u5,
            0,
            20e18,
            5
        );
        _approveAndMint(h5, t5, 180e18);

        console2.log("SHOVEL", h1);
        console2.log("BIGTECH", h2);
        console2.log("WATTS", h3);
        console2.log("RAILS", h4);
        console2.log("SEMIS", h5);
        console2.log("seeder", deployer);
    }

    function _approveAndMint(address haul, address[] memory tokens, uint256 gross) internal {
        for (uint256 i; i < tokens.length; ++i) {
            IERC20(tokens[i]).approve(haul, type(uint256).max);
        }
        Haul(haul).mint(gross);
    }
}
