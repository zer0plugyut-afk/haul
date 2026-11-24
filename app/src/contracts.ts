import { baseSepolia } from "wagmi/chains";

export const CHAIN = baseSepolia;
export const CHAIN_ID = baseSepolia.id;
export const EXPLORER = "https://sepolia.basescan.org";
export const MAINNET_EXPLORER = "https://basescan.org";

export const FACTORY_ADDRESS = "0x8Fc910d399d53c240307035722416afED2d419CC" as const;
export const FAUCET_ADDRESS = "0x5838c70C76Aa7b8075C3b81F53881458dF354Fd9" as const;
export const DEX_ADDRESS = "0xEF22aeA1897b58e64f7d7a198b160ABdEaa7654D" as const;
export const ZAPPER_ADDRESS = "0x916985d6367C57FA4F9Bf991401739AF8bF20823" as const;
export const DEPLOYER = "0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad" as const;

/** Canonical Morpho Blue on Base Sepolia (same CREATE2 address as other Morpho deployments). */
export const MORPHO_ADDRESS = "0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb" as const;
export const MORPHO_IRM = "0x46415998764C29aB2a25CbeA6254146D50D22687" as const;
export const MORPHO_ORACLE = "0x74aE64020f26659c7dC5D09FC2A6d3e75680b22D" as const;
export const MORPHO_LLTV = 770000000000000000n;
export const MORPHO_MARKET_ID = "0x1a4ca20df2c1d0d70f16cd073606f582911cbb0b556f142a1f5933ffa31af1cd" as const;
export const EVEN_ADDRESS = "0x36392Ec3Eb0C189a02AAD540363b587e96575fDA" as const;

/** Circle's official USDC on Base Sepolia (6 decimals). */
export const USDC_SEPOLIA = "0x036CbD53842c5426634e7929541eC2318f3dCF7e" as const;
/** Native USDC on Base mainnet — the token a production zap would use via Aerodrome/Uniswap. */
export const USDC_MAINNET = "0x833589fCD6eDb6E08f4c7C32D2913A12F3EF7c97" as const;
export const USDC_DECIMALS = 6;

export type MockGroup = "mega" | "semis" | "software" | "crypto" | "energy";

export const MOCK_LIST = [
  { symbol: "AAPLc", name: "Apple Inc.", decimals: 8 as const, sepolia: "0x589e1fd102b632221a7beD9106c38332860BE511", mainnet: "0xb200000000000000000000C2e324d24d7eEcd1fb", underlying: "AAPL", group: "mega" },
  { symbol: "NVDAc", name: "NVIDIA Corporation", decimals: 8 as const, sepolia: "0x9309bc588C1B98b76abD97392462052Fddb6cB3e", mainnet: "0xb20000000000000000000078ee7ce2fE4908108C", underlying: "NVDA", group: "semis" },
  { symbol: "TSLAc", name: "Tesla Inc.", decimals: 8 as const, sepolia: "0xA2F703C583f64D8367fEE29AB008D6c14AF33B38", mainnet: "0xb2000000000000000000001e800a7f5189430cD0", underlying: "TSLA", group: "energy" },
  { symbol: "MSFTc", name: "Microsoft Corporation", decimals: 8 as const, sepolia: "0x767A314A81559c1050eD1C9793fe947Da10980b8", mainnet: "0xB200000000000000000000Ab99cFa739E253872B", underlying: "MSFT", group: "mega" },
  { symbol: "GOOGLc", name: "Alphabet Inc.", decimals: 8 as const, sepolia: "0x7e1d12eEbd08959bA7a3719D9E87D05e19ff464D", mainnet: "0xb2000000000000000000002D0BA3164cc74f58B7", underlying: "GOOGL", group: "mega" },
  { symbol: "AMZNc", name: "Amazon.com Inc.", decimals: 8 as const, sepolia: "0x80EFdf9Af8Ec596BD629AC20975c2C198a50621B", mainnet: "0xb200000000000000000000d9192b6B456483C2E8", underlying: "AMZN", group: "mega" },
  { symbol: "METAc", name: "Meta Platforms Inc.", decimals: 8 as const, sepolia: "0x374337D2aD8D3851CdF7Dd95E808143f6C231626", mainnet: "0xb2000000000000000000008bC8786B856E61707C", underlying: "META", group: "mega" },
  { symbol: "NFLXc", name: "Netflix Inc", decimals: 8 as const, sepolia: "0xB51C78f0f48fb5D8F621fBBdC12162908F04EA5d", mainnet: "0xb20000000000000000000058B8c947e44011dFE6", underlying: "NFLX", group: "mega" },
  { symbol: "MSTRc", name: "Strategy Inc.", decimals: 8 as const, sepolia: "0xc2A8208A25d46758bd27B84DEA856F5161225eC1", mainnet: "0xb2000000000000000000004884b426556b92883d", underlying: "MSTR", group: "crypto" },
  { symbol: "HOODc", name: "Robinhood Markets, Inc.", decimals: 8 as const, sepolia: "0x0Ab9d0a78bc65a0A1a46303Ea810A7c2BBb060c6", mainnet: "0xb2000000000000000000006F944897540579D3f2", underlying: "HOOD", group: "crypto" },
  { symbol: "CRCLc", name: "Circle Internet Group Inc.", decimals: 8 as const, sepolia: "0x3F6c1E36fB7Eab8Dd7f669EB8d98B405ca578BB6", mainnet: "0xB20000000000000000000019f6E7C675b73C2e4D", underlying: "CRCL", group: "crypto" },
  { symbol: "SOFIc", name: "SoFi Technologies, Inc.", decimals: 8 as const, sepolia: "0x3f722E8B7f602d393E4B9720B932525f1544BE13", mainnet: "0xB2000000000000000000003eF37a7c863DC1482A", underlying: "SOFI", group: "crypto" },
  { symbol: "INTCc", name: "Intel Corporation", decimals: 8 as const, sepolia: "0x1064B838b51FF3b34518004b8bE0f11942e51385", mainnet: "0xB2000000000000000000004AFF16039bA04bdFBc", underlying: "INTC", group: "semis" },
  { symbol: "AMDc", name: "Advanced Micro Devices, Inc.", decimals: 8 as const, sepolia: "0x70Bd0310a46eb934a4395572779f8053eb75117d", mainnet: "0xB2000000000000000000000d8Ce462E99ee7A47B", underlying: "AMD", group: "semis" },
  { symbol: "AVGOc", name: "Broadcom Inc.", decimals: 8 as const, sepolia: "0xd34CbCC9b2e4f269719D0ea5E902aa942C4086d1", mainnet: "0xB200000000000000000000Fc737aeA6196aB5a4c", underlying: "AVGO", group: "semis" },
  { symbol: "ORCLc", name: "Oracle Corporation", decimals: 8 as const, sepolia: "0xbB063558B15898002F6B6ba81ab611fb99C8C974", mainnet: "0xb200000000000000000000347AFbA223D7B6b63C", underlying: "ORCL", group: "semis" },
  { symbol: "PLTRc", name: "Palantir Technologies Inc.", decimals: 8 as const, sepolia: "0x6c0216d6f5868d753Af912175A99738E09c6aB12", mainnet: "0xb2000000000000000000007d16372840dF4dAbbe", underlying: "PLTR", group: "software" },
  { symbol: "CRWDc", name: "CrowdStrike Holdings, Inc.", decimals: 8 as const, sepolia: "0x51dE033aEcFB2018b6b397FA049a2bce96E9a6a5", mainnet: "0xb200000000000000000000A0dE75786C9f8fC58c", underlying: "CRWD", group: "software" },
  { symbol: "JPMc", name: "JPMorgan Chase & Co.", decimals: 8 as const, sepolia: "0x8e685EE8B43efC53D2B7b1336fd0134DA9B1092a", mainnet: "0xB200000000000000000000FDe956536A25725156", underlying: "JPM", group: "energy" },
  { symbol: "XOMc", name: "ExxonMobil Holdings Corporation", decimals: 8 as const, sepolia: "0xC036C730C29d3C53862F0796bEA3A9fbf058fE26", mainnet: "0xb20000000000000000000065F7d0D6aac5fD4Bfd", underlying: "XOM", group: "energy" },
] as const;

export type MockToken = (typeof MOCK_LIST)[number];
export type MockSymbol = MockToken["symbol"];

export const MOCKS = Object.fromEntries(MOCK_LIST.map((m) => [m.symbol, m])) as unknown as Record<MockSymbol, MockToken>;
export const MOCK_SYMBOLS = MOCK_LIST.map((m) => m.symbol) as MockSymbol[];

export const MOCK_BY_SEPOLIA: Record<string, MockToken> = Object.fromEntries(
  MOCK_LIST.map((m) => [m.sepolia.toLowerCase(), m]),
);

export const UNDERLYING: Record<string, string> = Object.fromEntries(MOCK_LIST.map((m) => [m.symbol, m.underlying]));

export const ASSET_GROUPS: { id: MockGroup; label: string }[] = [
  { id: "mega", label: "Mega-cap" },
  { id: "semis", label: "Semiconductors" },
  { id: "software", label: "Software" },
  { id: "crypto", label: "Crypto & brokers" },
  { id: "energy", label: "Auto, energy & finance" },
];

export const PLATFORM_FEE_BPS = 25;
export const DEFAULT_CREATOR_FEE_BPS = 50;
export const DEFAULT_MIN_BUY_USD = 5;

export const X_URL = "https://x.com/hack_sometimes";
export const GITHUB_URL = "https://github.com/zer0plugyut-afk/haul";

export const DISCLAIMER =
  "Historical numbers, not forecasts. Tokenized stocks give price exposure only. Not available to US persons or restricted regions.";

export function mockOf(addr?: string): MockToken | undefined {
  return addr ? MOCK_BY_SEPOLIA[addr.toLowerCase()] : undefined;
}

/** Unix deadline for a testnet USDC zap (default 20 minutes). */
export function zapDeadline(seconds = 20 * 60): bigint {
  return BigInt(Math.floor(Date.now() / 1000) + seconds);
}
