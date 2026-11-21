// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {Haul} from "../src/Haul.sol";
import {HaulFactory} from "../src/HaulFactory.sol";
import {HaulZapper} from "../src/HaulZapper.sol";
import {MockDex} from "../src/mocks/MockDex.sol";
import {MockStock} from "../src/mocks/MockStock.sol";
import {Faucet} from "../src/mocks/Faucet.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";

/// @notice Deploys extra mock B20s, a new faucet, a USDC MockDex + zapper, and seeds demo hauls.
/// @dev Reads PRIVATE_KEY from the environment. Do not hardcode keys or RPC URLs.
///      Existing factory / first five mocks are the Base Sepolia deployments from 21 Nov 2026.
contract ExpandAndSeed is Script {
    address constant USDC = 0x036CbD53842c5426634e7929541eC2318f3dCF7e;
    address constant FACTORY = 0x28EF9A3C26e3d16B3047b84e9EA7d3a6e83389f5;
    address constant AAPL = 0x589e1fd102b632221a7beD9106c38332860BE511;
    address constant NVDA = 0x9309bc588C1B98b76abD97392462052Fddb6cB3e;
    address constant TSLA = 0xA2F703C583f64D8367fEE29AB008D6c14AF33B38;
    address constant MSFT = 0x767A314A81559c1050eD1C9793fe947Da10980b8;
    address constant GOOGL = 0x7e1d12eEbd08959bA7a3719D9E87D05e19ff464D;

    uint256 constant SEED = 100_000 * 1e8;
    uint256 constant DEX_INV = 50_000 * 1e8;

    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(pk);

        vm.startBroadcast(pk);

        MockStock amzn = new MockStock("Amazon.com Inc. (Testnet Mock)", "AMZNc", 8, deployer);
        MockStock meta = new MockStock("Meta Platforms Inc. (Testnet Mock)", "METAc", 8, deployer);
        MockStock mstr = new MockStock("Strategy Inc. (Testnet Mock)", "MSTRc", 8, deployer);
        MockStock hood = new MockStock("Robinhood Markets, Inc. (Testnet Mock)", "HOODc", 8, deployer);
        MockStock crcl = new MockStock("Circle Internet Group Inc. (Testnet Mock)", "CRCLc", 8, deployer);
        MockStock intc = new MockStock("Intel Corporation (Testnet Mock)", "INTCc", 8, deployer);
        MockStock amd = new MockStock("Advanced Micro Devices, Inc. (Testnet Mock)", "AMDc", 8, deployer);
        MockStock nflx = new MockStock("Netflix Inc. (Testnet Mock)", "NFLXc", 8, deployer);
        MockStock pltr = new MockStock("Palantir Technologies Inc. (Testnet Mock)", "PLTRc", 8, deployer);
        MockStock orcl = new MockStock("Oracle Corporation (Testnet Mock)", "ORCLc", 8, deployer);
        MockStock crwd = new MockStock("CrowdStrike Holdings, Inc. (Testnet Mock)", "CRWDc", 8, deployer);
        MockStock jpm = new MockStock("JPMorgan Chase & Co. (Testnet Mock)", "JPMc", 8, deployer);
        MockStock sofi = new MockStock("SoFi Technologies, Inc. (Testnet Mock)", "SOFIc", 8, deployer);
        MockStock avgo = new MockStock("Broadcom Inc. (Testnet Mock)", "AVGOc", 8, deployer);
        MockStock xom = new MockStock("ExxonMobil Holdings Corporation (Testnet Mock)", "XOMc", 8, deployer);

        address[] memory all = new address[](20);
        all[0] = AAPL;
        all[1] = NVDA;
        all[2] = TSLA;
        all[3] = MSFT;
        all[4] = GOOGL;
        all[5] = address(amzn);
        all[6] = address(meta);
        all[7] = address(mstr);
        all[8] = address(hood);
        all[9] = address(crcl);
        all[10] = address(intc);
        all[11] = address(amd);
        all[12] = address(nflx);
        all[13] = address(pltr);
        all[14] = address(orcl);
        all[15] = address(crwd);
        all[16] = address(jpm);
        all[17] = address(sofi);
        all[18] = address(avgo);
        all[19] = address(xom);

        Faucet faucet = new Faucet(deployer, all, 10 * 1e8, 1 days);
        MockDex dex = new MockDex(USDC, deployer);
        HaulZapper zapper = new HaulZapper(address(dex), FACTORY);

        // Fund faucet + dex. New mocks are minted; existing five are minted by this same owner.
        MockStock[20] memory stocks;
        stocks[0] = MockStock(AAPL);
        stocks[1] = MockStock(NVDA);
        stocks[2] = MockStock(TSLA);
        stocks[3] = MockStock(MSFT);
        stocks[4] = MockStock(GOOGL);
        stocks[5] = amzn;
        stocks[6] = meta;
        stocks[7] = mstr;
        stocks[8] = hood;
        stocks[9] = crcl;
        stocks[10] = intc;
        stocks[11] = amd;
        stocks[12] = nflx;
        stocks[13] = pltr;
        stocks[14] = orcl;
        stocks[15] = crwd;
        stocks[16] = jpm;
        stocks[17] = sofi;
        stocks[18] = avgo;
        stocks[19] = xom;

        for (uint256 i; i < 20; ++i) {
            stocks[i].mint(address(faucet), SEED);
            stocks[i].mint(address(dex), DEX_INV);
            if (i >= 5) stocks[i].mint(deployer, SEED);
        }

        address[] memory priced = all;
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
        dex.setPrices(priced, prices);

        HaulFactory factory = HaulFactory(FACTORY);
        _seed(factory, deployer, stocks);

        vm.stopBroadcast();

        console2.log("Faucet", address(faucet));
        console2.log("MockDex", address(dex));
        console2.log("Zapper", address(zapper));
        console2.log("AMZNc", address(amzn));
        console2.log("METAc", address(meta));
        console2.log("MSTRc", address(mstr));
        console2.log("HOODc", address(hood));
        console2.log("CRCLc", address(crcl));
        console2.log("INTCc", address(intc));
        console2.log("AMDc", address(amd));
        console2.log("NFLXc", address(nflx));
        console2.log("PLTRc", address(pltr));
        console2.log("ORCLc", address(orcl));
        console2.log("CRWDc", address(crwd));
        console2.log("JPMc", address(jpm));
        console2.log("SOFIc", address(sofi));
        console2.log("AVGOc", address(avgo));
        console2.log("XOMc", address(xom));
        console2.log("deployer", deployer);
    }

    function _seed(HaulFactory factory, address deployer, MockStock[20] memory s) internal {
        // indices: 0 AAPL 1 NVDA 2 TSLA 3 MSFT 4 GOOGL 5 AMZN 6 META 7 MSTR 8 HOOD 9 CRCL
        // 10 INTC 11 AMD 12 NFLX 13 PLTR 14 ORCL 15 CRWD 16 JPM 17 SOFI 18 AVGO 19 XOM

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
