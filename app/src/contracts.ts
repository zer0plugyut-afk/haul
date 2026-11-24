import { baseSepolia } from "wagmi/chains";

export const CHAIN = baseSepolia;
export const CHAIN_ID = baseSepolia.id;
export const EXPLORER = "https://sepolia.basescan.org";
export const MAINNET_EXPLORER = "https://basescan.org";

export const FACTORY_ADDRESS = "0xB8C7287532848EA0F7B20b27721CcB12239cfe1d" as const;
export const FAUCET_ADDRESS = "0xd028e053d6BfC3027ac65DBa4A27a047cE61E7e4" as const;
export const DEX_ADDRESS = "0x2F462B084875DEeeF5dbBc5c034008A653FC5896" as const;
export const ZAPPER_ADDRESS = "0x5c2fE1cC80bfEbf11BC571c18462A781337F1422" as const;
export const DEPLOYER = "0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad" as const;

/** Canonical Morpho Blue on Base Sepolia (same CREATE2 address as other Morpho deployments). */
export const MORPHO_ADDRESS = "0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb" as const;
export const MORPHO_IRM = "0x46415998764C29aB2a25CbeA6254146D50D22687" as const;
export const MORPHO_ORACLE = "0x1dB2e2d23412E9D3608A34D5Fcb28Af3B0cc973c" as const;
export const MORPHO_LLTV = 770000000000000000n;
export const MORPHO_MARKET_ID = "0xf694004c4bf341cf5eba6fa4b7e78888018ab277da79ee2b2136541b231b4f84" as const;
export const EVEN_ADDRESS = "0xCfB28A038F00CC525Dacb58a37B195199A4ae64e" as const;

/** Circle's official USDC on Base Sepolia (6 decimals). */
export const USDC_SEPOLIA = "0x036CbD53842c5426634e7929541eC2318f3dCF7e" as const;
/** Native USDC on Base mainnet — the token a production zap would use via Aerodrome/Uniswap. */
export const USDC_MAINNET = "0x833589fCD6eDb6E08f4c7C32D2913A12F3EF7c97" as const;
export const USDC_DECIMALS = 6;

export type MockGroup = "mega" | "semis" | "software" | "crypto" | "energy";

export const MOCK_LIST = [
  { symbol: "AAPLc", name: "Apple Inc.", decimals: 8 as const, sepolia: "0x4c9105Dd2E251281350b8a098a064660F7ccADe2", mainnet: "0xb200000000000000000000C2e324d24d7eEcd1fb", underlying: "AAPL", group: "mega" },
  { symbol: "NVDAc", name: "NVIDIA Corporation", decimals: 8 as const, sepolia: "0x610c6592154B3110322DBA67F41A8ed7b9b1A04F", mainnet: "0xb20000000000000000000078ee7ce2fE4908108C", underlying: "NVDA", group: "semis" },
  { symbol: "TSLAc", name: "Tesla Inc.", decimals: 8 as const, sepolia: "0x850be0208555389e4fDA5307a763D3646F75ba41", mainnet: "0xb2000000000000000000001e800a7f5189430cD0", underlying: "TSLA", group: "energy" },
  { symbol: "MSFTc", name: "Microsoft Corporation", decimals: 8 as const, sepolia: "0xaB6Ab8fb9d97bC86f4e35DBEb54B7721c893ecEF", mainnet: "0xB200000000000000000000Ab99cFa739E253872B", underlying: "MSFT", group: "mega" },
  { symbol: "GOOGLc", name: "Alphabet Inc.", decimals: 8 as const, sepolia: "0x68c3Fac1d08376c67af3EBBd2dB752247EC31551", mainnet: "0xb2000000000000000000002D0BA3164cc74f58B7", underlying: "GOOGL", group: "mega" },
  { symbol: "AMZNc", name: "Amazon.com Inc.", decimals: 8 as const, sepolia: "0x7b4F7cB8f4ee37D24CB6A8558A9f145F7E287DB2", mainnet: "0xb200000000000000000000d9192b6B456483C2E8", underlying: "AMZN", group: "mega" },
  { symbol: "METAc", name: "Meta Platforms Inc.", decimals: 8 as const, sepolia: "0x1b10591449cc4b15fDeDF38aB7eC1171334C9E10", mainnet: "0xb2000000000000000000008bC8786B856E61707C", underlying: "META", group: "mega" },
  { symbol: "NFLXc", name: "Netflix Inc", decimals: 8 as const, sepolia: "0x14279737a8Fb79bac38Aac48fAe6d0f25fd52683", mainnet: "0xb20000000000000000000058B8c947e44011dFE6", underlying: "NFLX", group: "mega" },
  { symbol: "MSTRc", name: "Strategy Inc.", decimals: 8 as const, sepolia: "0x818997bAb635bcbA2f17F6A067F49a342a33131a", mainnet: "0xb2000000000000000000004884b426556b92883d", underlying: "MSTR", group: "crypto" },
  { symbol: "HOODc", name: "Robinhood Markets, Inc.", decimals: 8 as const, sepolia: "0x1E79110f97dC332E67053f78e621e6Ac3490B6e5", mainnet: "0xb2000000000000000000006F944897540579D3f2", underlying: "HOOD", group: "crypto" },
  { symbol: "CRCLc", name: "Circle Internet Group Inc.", decimals: 8 as const, sepolia: "0x356bCB777c4c1a59834b6dB7Bc5bdac4B24104aa", mainnet: "0xB20000000000000000000019f6E7C675b73C2e4D", underlying: "CRCL", group: "crypto" },
  { symbol: "SOFIc", name: "SoFi Technologies, Inc.", decimals: 8 as const, sepolia: "0xCF2c28b498B6b523c4300433850Ee99138865488", mainnet: "0xB2000000000000000000003eF37a7c863DC1482A", underlying: "SOFI", group: "crypto" },
  { symbol: "INTCc", name: "Intel Corporation", decimals: 8 as const, sepolia: "0xC17593c2d0Fd4079Ee3502C9da74596C9684855c", mainnet: "0xB2000000000000000000004AFF16039bA04bdFBc", underlying: "INTC", group: "semis" },
  { symbol: "AMDc", name: "Advanced Micro Devices, Inc.", decimals: 8 as const, sepolia: "0xC921ff38301636490Ffd540841535d0c941420bE", mainnet: "0xB2000000000000000000000d8Ce462E99ee7A47B", underlying: "AMD", group: "semis" },
  { symbol: "AVGOc", name: "Broadcom Inc.", decimals: 8 as const, sepolia: "0x0E85c3339A063e936635B72AF3e04E006A238707", mainnet: "0xB200000000000000000000Fc737aeA6196aB5a4c", underlying: "AVGO", group: "semis" },
  { symbol: "ORCLc", name: "Oracle Corporation", decimals: 8 as const, sepolia: "0x2Bd9eb1E2f786FF90142d65869f99D960aC6Bca5", mainnet: "0xb200000000000000000000347AFbA223D7B6b63C", underlying: "ORCL", group: "semis" },
  { symbol: "PLTRc", name: "Palantir Technologies Inc.", decimals: 8 as const, sepolia: "0x9f35698D6c0D6CDE31afA0E6E4DdBd0F5921cFD6", mainnet: "0xb2000000000000000000007d16372840dF4dAbbe", underlying: "PLTR", group: "software" },
  { symbol: "CRWDc", name: "CrowdStrike Holdings, Inc.", decimals: 8 as const, sepolia: "0xEF1A8EaC66714dba41136832B7b72dedDF1950eF", mainnet: "0xb200000000000000000000A0dE75786C9f8fC58c", underlying: "CRWD", group: "software" },
  { symbol: "JPMc", name: "JPMorgan Chase & Co.", decimals: 8 as const, sepolia: "0xC267891Bc905AA2579bF4F4Fb82F1bEA720DA106", mainnet: "0xB200000000000000000000FDe956536A25725156", underlying: "JPM", group: "energy" },
  { symbol: "XOMc", name: "ExxonMobil Holdings Corporation", decimals: 8 as const, sepolia: "0x3282EBFD9c0388Fd98530b4901014AEde8E9B80d", mainnet: "0xb20000000000000000000065F7d0D6aac5fD4Bfd", underlying: "XOM", group: "energy" },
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
