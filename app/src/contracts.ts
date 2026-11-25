import { baseSepolia } from "wagmi/chains";

export const CHAIN = baseSepolia;
export const CHAIN_ID = baseSepolia.id;
export const EXPLORER = "https://sepolia.basescan.org";
export const MAINNET_EXPLORER = "https://basescan.org";

export const FACTORY_ADDRESS = "0x8dD17dF45Abb930D5DB39b03760885dA463eA123" as const;
export const FAUCET_ADDRESS = "0x0Ed1c9F465bDcF984E09f6fC3d8e98A10842812C" as const;
export const DEX_ADDRESS = "0xad6699A7f21a0F554Ef707AdAc45CFb64721F95F" as const;
export const ZAPPER_ADDRESS = "0xf2f4E41F30458C483C4e0fA93843b8801505E394" as const;
export const DEPLOYER = "0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad" as const;

/** Canonical Morpho Blue on Base Sepolia (same CREATE2 address as other Morpho deployments). */
export const MORPHO_ADDRESS = "0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb" as const;
export const MORPHO_IRM = "0x46415998764C29aB2a25CbeA6254146D50D22687" as const;
export const MORPHO_ORACLE = "0xEb2Fa26D167d46EA2b434329031D704C05b74b20" as const;
export const MORPHO_LLTV = 770000000000000000n;
export const MORPHO_MARKET_ID = "0xc1ffff5e5c20ee73a2fab60b57ba2e8bfa4a69de372fcf2f49de1cf9caa617c0" as const;
export const EVEN_ADDRESS = "0x9851a7dd94dD2cd0B27d075e320D5558Ca273bDF" as const;

/** Circle's official USDC on Base Sepolia (6 decimals). */
export const USDC_SEPOLIA = "0x036CbD53842c5426634e7929541eC2318f3dCF7e" as const;
/** Native USDC on Base mainnet — the token a production zap would use via Aerodrome/Uniswap. */
export const USDC_MAINNET = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as const;
export const USDC_DECIMALS = 6;

export type MockGroup = "mega" | "semis" | "software" | "crypto" | "energy" | "consumer" | "health" | "industrial";

export const MOCK_LIST = [
  { symbol: "AAPLc", name: "Apple Inc.", decimals: 8 as const, sepolia: "0x87b8476C6CA3C4FFB41cd302758499b9b80a717b", mainnet: "0xb200000000000000000000C2e324d24d7eEcd1fb", underlying: "AAPL", group: "mega" },
  { symbol: "NVDAc", name: "NVIDIA Corporation", decimals: 8 as const, sepolia: "0x1C4f6CF9A23568313B77B36dE6C0f42FC77a1D15", mainnet: "0xb20000000000000000000078ee7ce2fE4908108C", underlying: "NVDA", group: "semis" },
  { symbol: "TSLAc", name: "Tesla Inc.", decimals: 8 as const, sepolia: "0x6a88d5de86Ea63F0F8a9bCf54A8F846E36aDc719", mainnet: "0xb2000000000000000000001e800a7f5189430cD0", underlying: "TSLA", group: "energy" },
  { symbol: "MSFTc", name: "Microsoft Corporation", decimals: 8 as const, sepolia: "0x3a362240489B94E254eE9282662F3bcF1E392A27", mainnet: "0xB200000000000000000000Ab99cFa739E253872B", underlying: "MSFT", group: "mega" },
  { symbol: "GOOGLc", name: "Alphabet Inc.", decimals: 8 as const, sepolia: "0x80F58459448FA151C92948DcEf751Ae3345370aa", mainnet: "0xb2000000000000000000002D0BA3164cc74f58B7", underlying: "GOOGL", group: "mega" },
  { symbol: "AMZNc", name: "Amazon.com Inc.", decimals: 8 as const, sepolia: "0x414Bd7e5e9A84d6601bbDF4a9Fba96Df6FbABB3d", mainnet: "0xb200000000000000000000d9192b6B456483C2E8", underlying: "AMZN", group: "mega" },
  { symbol: "METAc", name: "Meta Platforms Inc.", decimals: 8 as const, sepolia: "0xC2cB49bBBB3ABF380538160D4d3cDA9a34b1Ade9", mainnet: "0xb2000000000000000000008bC8786B856E61707C", underlying: "META", group: "mega" },
  { symbol: "NFLXc", name: "Netflix Inc", decimals: 8 as const, sepolia: "0x38ffD7B5ed2594092961f4E1A09F8801c1BdCB56", mainnet: "0xb20000000000000000000058B8c947e44011dFE6", underlying: "NFLX", group: "mega" },
  { symbol: "MSTRc", name: "Strategy Inc.", decimals: 8 as const, sepolia: "0xD10481c07B39466eadb0e687d20793e8b9C63366", mainnet: "0xb2000000000000000000004884b426556b92883d", underlying: "MSTR", group: "crypto" },
  { symbol: "HOODc", name: "Robinhood Markets, Inc.", decimals: 8 as const, sepolia: "0xf4c14e85B12C2CE32378F0cC20FCDDA446524389", mainnet: "0xb2000000000000000000006F944897540579D3f2", underlying: "HOOD", group: "crypto" },
  { symbol: "CRCLc", name: "Circle Internet Group Inc.", decimals: 8 as const, sepolia: "0x4Da056c129f77D691450C5BC52DB9Bd1F6C35b57", mainnet: "0xB20000000000000000000019f6E7C675b73C2e4D", underlying: "CRCL", group: "crypto" },
  { symbol: "SOFIc", name: "SoFi Technologies, Inc.", decimals: 8 as const, sepolia: "0x9531ca9949D9F6a1430583Ebbd2344B14F038dE4", mainnet: "0xB2000000000000000000003eF37a7c863DC1482A", underlying: "SOFI", group: "crypto" },
  { symbol: "INTCc", name: "Intel Corporation", decimals: 8 as const, sepolia: "0x343Ca301101A3d1542705a2C4920c723A3cb01c3", mainnet: "0xB2000000000000000000004AFF16039bA04bdFBc", underlying: "INTC", group: "semis" },
  { symbol: "AMDc", name: "Advanced Micro Devices, Inc.", decimals: 8 as const, sepolia: "0xDfF5dcAA254E71a23fA2E0f7528a329319876265", mainnet: "0xB2000000000000000000000d8Ce462E99ee7A47B", underlying: "AMD", group: "semis" },
  { symbol: "AVGOc", name: "Broadcom Inc.", decimals: 8 as const, sepolia: "0xd6604e3595a3D4eD2D7e5447e631488AD0284C33", mainnet: "0xB200000000000000000000Fc737aeA6196aB5a4c", underlying: "AVGO", group: "semis" },
  { symbol: "ORCLc", name: "Oracle Corporation", decimals: 8 as const, sepolia: "0xC8493d1608d77A0f1985FacB73d1516BC76F07bf", mainnet: "0xb200000000000000000000347AFbA223D7B6b63C", underlying: "ORCL", group: "semis" },
  { symbol: "PLTRc", name: "Palantir Technologies Inc.", decimals: 8 as const, sepolia: "0xcc87b4f9a3fF8aF6a3CBDA26f6b54DB66CA29eE9", mainnet: "0xb2000000000000000000007d16372840dF4dAbbe", underlying: "PLTR", group: "software" },
  { symbol: "CRWDc", name: "CrowdStrike Holdings, Inc.", decimals: 8 as const, sepolia: "0xbce9DF6F19DDD1F29a193BF0034B6f2dD9a6eB20", mainnet: "0xb200000000000000000000A0dE75786C9f8fC58c", underlying: "CRWD", group: "software" },
  { symbol: "JPMc", name: "JPMorgan Chase & Co.", decimals: 8 as const, sepolia: "0x5b2d0Fbc2E04647344f07f089329233b25816E9d", mainnet: "0xB200000000000000000000FDe956536A25725156", underlying: "JPM", group: "energy" },
  { symbol: "XOMc", name: "ExxonMobil Holdings Corporation", decimals: 8 as const, sepolia: "0xA4D366c5E9467c366dF9bABF3d9EA92A856DBDED", mainnet: "0xb20000000000000000000065F7d0D6aac5fD4Bfd", underlying: "XOM", group: "energy" },
  { symbol: "ANETc", name: "Arista Networks, Inc.", decimals: 8 as const, mainnet: "0xB200000000000000000000E71D4E45D1421251cb", underlying: "ANET", group: "software" },
  { symbol: "ANTc", name: "Anthropic, PBC", decimals: 8 as const, mainnet: "0xb20000000000000000000016e38FD364d271Ba28", underlying: "ANT", group: "software" },
  { symbol: "APPc", name: "AppLovin Corporation", decimals: 8 as const, mainnet: "0xb20000000000000000000006f910a0e7BBD3c168", underlying: "APP", group: "software" },
  { symbol: "BMNRc", name: "BitMine Immersion Technologies, Inc.", decimals: 8 as const, mainnet: "0xB200000000000000000000eA2df44A307CaB279C", underlying: "BMNR", group: "crypto" },
  { symbol: "CRMc", name: "Salesforce, Inc.", decimals: 8 as const, mainnet: "0xB2000000000000000000006432a3a7991e718DBB", underlying: "CRM", group: "software" },
  { symbol: "GTLBc", name: "GitLab Inc.", decimals: 8 as const, mainnet: "0xb200000000000000000000df14B76C292A32982d", underlying: "GTLB", group: "software" },
  { symbol: "LRCXc", name: "Lam Research Corporation", decimals: 8 as const, mainnet: "0xB20000000000000000000034975347FF1848AAb9", underlying: "LRCX", group: "semis" },
  { symbol: "QCOMc", name: "Qualcomm Incorporated", decimals: 8 as const, mainnet: "0xB2000000000000000000005672D78eFF30D24665", underlying: "QCOM", group: "semis" },
  { symbol: "AMCc", name: "AMC Entertainment Holdings, Inc.", decimals: 8 as const, mainnet: "0xB200000000000000000000CD7e6b8042cb7c2BB5", underlying: "AMC", group: "consumer" },
  { symbol: "DJTc", name: "Trump Media & Technology Group Corp.", decimals: 8 as const, mainnet: "0xb200000000000000000000428E3a3eebBb20692B", underlying: "DJT", group: "software" },
  { symbol: "RDDTc", name: "Reddit, Inc.", decimals: 8 as const, mainnet: "0xb20000000000000000000066242d4067724cB7A1", underlying: "RDDT", group: "software" },
  { symbol: "CMGc", name: "Chipotle Mexican Grill, Inc.", decimals: 8 as const, mainnet: "0xB200000000000000000000E4A60215E10D6D8c2b", underlying: "CMG", group: "consumer" },
  { symbol: "CVNAc", name: "Carvana Co.", decimals: 8 as const, mainnet: "0xb200000000000000000000Ffb10718f880A48274", underlying: "CVNA", group: "consumer" },
  { symbol: "LULUc", name: "lululemon athletica inc.", decimals: 8 as const, mainnet: "0xB200000000000000000000989dc22D3656717734", underlying: "LULU", group: "consumer" },
  { symbol: "RIVNc", name: "Rivian Automotive, Inc.", decimals: 8 as const, mainnet: "0xB2000000000000000000003e4249C65bd6c037d9", underlying: "RIVN", group: "energy" },
  { symbol: "JNJc", name: "Johnson & Johnson", decimals: 8 as const, mainnet: "0xb20000000000000000000090658e3f9b29E2f5C2", underlying: "JNJ", group: "health" },
  { symbol: "MRKc", name: "Merck & Co., Inc.", decimals: 8 as const, mainnet: "0xb200000000000000000000241fe94fe97FcBf034", underlying: "MRK", group: "health" },
  { symbol: "UNHc", name: "UnitedHealth Group Incorporated", decimals: 8 as const, mainnet: "0xb200000000000000000000c367d37d07150182A2", underlying: "UNH", group: "health" },
  { symbol: "MNSTc", name: "Monster Beverage Corporation", decimals: 8 as const, mainnet: "0xb2000000000000000000005BCdE0a6926919FEF9", underlying: "MNST", group: "consumer" },
  { symbol: "BACc", name: "Bank of America Corporation", decimals: 8 as const, mainnet: "0xB200000000000000000000E3e784CDF88Df2959d", underlying: "BAC", group: "energy" },
  { symbol: "PYPLc", name: "PayPal Holdings, Inc.", decimals: 8 as const, mainnet: "0xb200000000000000000000450ad3abE5d4846c6E", underlying: "PYPL", group: "crypto" },
  { symbol: "LUVc", name: "Southwest Airlines Company", decimals: 8 as const, mainnet: "0xb200000000000000000000d5c0393796E92FCAB0", underlying: "LUV", group: "industrial" },
  { symbol: "RKLBc", name: "Rocket Lab Corporation", decimals: 8 as const, mainnet: "0xb200000000000000000000e8E50CBbb9a3861a3C", underlying: "RKLB", group: "industrial" },
  { symbol: "VRTc", name: "Vertiv Holdings Co", decimals: 8 as const, mainnet: "0xB200000000000000000000b2E8dBA585B1ffB158", underlying: "VRT", group: "industrial" },
  { symbol: "MPc", name: "MP Materials Corp.", decimals: 8 as const, mainnet: "0xB2000000000000000000003958003d801724F9d3", underlying: "MP", group: "industrial" },
  { symbol: "VSTc", name: "Vistra Corp.", decimals: 8 as const, mainnet: "0xB20000000000000000000079DC24fe2FBD09110f", underlying: "VST", group: "energy" },
] as const;

export type MockSymbol = (typeof MOCK_LIST)[number]["symbol"];
export type MockToken = Omit<(typeof MOCK_LIST)[number], "sepolia"> & { sepolia?: `0x${string}` };

export const MOCKS = Object.fromEntries(MOCK_LIST.map((m) => [m.symbol, m])) as unknown as Record<MockSymbol, MockToken>;
export const MOCK_SYMBOLS = MOCK_LIST.map((m) => m.symbol) as MockSymbol[];

export const MOCK_BY_SEPOLIA: Record<string, MockToken> = Object.fromEntries(
  MOCK_LIST.filter((m): m is typeof m & { sepolia: `0x${string}` } => "sepolia" in m).map((m) => [m.sepolia.toLowerCase(), m]),
);

export const MOCK_BY_MAINNET: Record<string, MockToken> = Object.fromEntries(
  MOCK_LIST.map((m) => [m.mainnet.toLowerCase(), m]),
);

export const UNDERLYING: Record<string, string> = Object.fromEntries(MOCK_LIST.map((m) => [m.symbol, m.underlying]));

export const ASSET_GROUPS: { id: MockGroup; label: string }[] = [
  { id: "mega", label: "Mega-cap" },
  { id: "semis", label: "Semiconductors" },
  { id: "software", label: "Software" },
  { id: "crypto", label: "Crypto & brokers" },
  { id: "energy", label: "Auto, energy & finance" },
  { id: "consumer", label: "Consumer" },
  { id: "health", label: "Health care" },
  { id: "industrial", label: "Industrials" },
];

export const PLATFORM_FEE_BPS = 25;
export const DEFAULT_CREATOR_FEE_BPS = 50;
export const DEFAULT_MIN_BUY_USD = 5;

export const X_URL = "https://x.com/hack_sometimes";
export const GITHUB_URL = "https://github.com/zer0plugyut-afk/haul";

export const DISCLAIMER =
  "Historical numbers, not forecasts. Tokenized stocks give price exposure only. Not available to US persons or restricted regions.";

export function mockOf(addr?: string): MockToken | undefined {
  if (!addr) return undefined;
  const k = addr.toLowerCase();
  return MOCK_BY_SEPOLIA[k] ?? MOCK_BY_MAINNET[k];
}

export function tokenAddress(token: MockToken, network: "testnet" | "mainnet"): `0x${string}` {
  const addr = network === "mainnet" ? token.mainnet : token.sepolia;
  if (!addr) throw new Error(`${token.symbol} is mainnet-only`);
  return addr as `0x${string}`;
}

/** Slipstream USDC pools the AerodromeDex adapter can use. Not yet set on the live dex. */
export const MAINNET_USDC_POOLS = {
  RDDTc: "0x40FbDd107d0582763FE42d4371D059B5eb48be87",
  PYPLc: "0x0A63679f5F15AEE25EAeE62Ca299D6802Ff163C0",
} as const satisfies Partial<Record<MockSymbol, `0x${string}`>>;

export type NetworkPack = {
  network: "testnet" | "mainnet";
  chainId: number;
  explorer: string;
  factory: `0x${string}`;
  faucet: `0x${string}` | undefined;
  dex: `0x${string}`;
  zapper: `0x${string}`;
  usdc: `0x${string}`;
  even: `0x${string}`;
};

// Filled after this round's deploys. Keep in sync with deployments/*.md.
export const SEPOLIA_PACK: NetworkPack = {
  network: "testnet",
  chainId: 84532,
  explorer: EXPLORER,
  factory: FACTORY_ADDRESS,
  faucet: FAUCET_ADDRESS,
  dex: DEX_ADDRESS,
  zapper: ZAPPER_ADDRESS,
  usdc: USDC_SEPOLIA,
  even: EVEN_ADDRESS,
};

export const MAINNET_PACK: NetworkPack = {
  network: "mainnet",
  chainId: 8453,
  explorer: MAINNET_EXPLORER,
  factory: "0xcc37240Cd9f05dFC96d32FAfc03CF933D24C6Cc3",
  faucet: undefined,
  dex: "0x54901d4Db5d1f2f97e0A05A99D8cb238354a4780",
  zapper: "0x8869cF717f81c3D42d26ca05A2D70bDFbC78ca1e",
  usdc: USDC_MAINNET,
  even: "0x80478A66C9D340B23258233200d60b7C60f91901",
};

export const MAINNET_DEPLOYER = "0x43eCF49466C59D6D3699cAd2716f951E3D603B10" as const;
export const MAINNET_HAULS = {
  EVEN: "0x80478A66C9D340B23258233200d60b7C60f91901",
  CLOUD: "0x9D6D4c194911f9AfA8E3D8dE9164eACE0F31532e",
  MAG5: "0x912e0a7C1a86e91FC291e8d567934F1c84e794c3",
  BIGTECH: "0x503968cb30048372Fb8cA99B674c4562CEe54545",
  RAILS: "0x25BD6e12031800776B48689F90DC074dBA561ca5",
  SEMIS: "0x4336fCd4ad436245459bD360507E4a6879C99c76",
} as const;

export function packFor(network: "testnet" | "mainnet"): NetworkPack {
  return network === "mainnet" ? MAINNET_PACK : SEPOLIA_PACK;
}

/** Unix deadline for a testnet USDC zap (default 20 minutes). */
export function zapDeadline(seconds = 20 * 60): bigint {
  return BigInt(Math.floor(Date.now() / 1000) + seconds);
}
