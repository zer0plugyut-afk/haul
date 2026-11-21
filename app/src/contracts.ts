import { baseSepolia } from "wagmi/chains";

export const CHAIN = baseSepolia;
export const CHAIN_ID = baseSepolia.id;
export const EXPLORER = "https://sepolia.basescan.org";

export const FACTORY_ADDRESS = "0x28EF9A3C26e3d16B3047b84e9EA7d3a6e83389f5" as const;
export const FAUCET_ADDRESS = "0x63f7531E0d158Ae6c7485fa7728729e1b436dd66" as const;
export const DEPLOYER = "0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad" as const;

export const MOCKS = {
  AAPLc: "0x589e1fd102b632221a7beD9106c38332860BE511",
  NVDAc: "0x9309bc588C1B98b76abD97392462052Fddb6cB3e",
  TSLAc: "0xA2F703C583f64D8367fEE29AB008D6c14AF33B38",
  MSFTc: "0x767A314A81559c1050eD1C9793fe947Da10980b8",
  GOOGLc: "0x7e1d12eEbd08959bA7a3719D9E87D05e19ff464D",
} as const;

export type MockSymbol = keyof typeof MOCKS;

export const MOCK_SYMBOLS = Object.keys(MOCKS) as MockSymbol[];

export const UNDERLYING: Record<string, string> = {
  AAPLc: "AAPL",
  NVDAc: "NVDA",
  TSLAc: "TSLA",
  MSFTc: "MSFT",
  GOOGLc: "GOOGL",
};

export const PLATFORM_FEE_BPS = 25;
export const DEFAULT_CREATOR_FEE_BPS = 50;
export const DEFAULT_MIN_BUY_USD = 20;

export const X_URL = "https://x.com/hack_sometimes";
export const GITHUB_URL = "https://github.com/zer0plugyut-afk/haul";

export const DISCLAIMER =
  "Historical numbers, not forecasts. Tokenized stocks give price exposure only. Not available to US persons or restricted regions.";
