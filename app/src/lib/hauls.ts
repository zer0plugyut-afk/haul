import type { Stock, Backtest } from "./api";
import { fetchBacktest, underlyingTicker } from "./api";
import { mockOf, type MockToken } from "../contracts";

export type HaulView = {
  address: `0x${string}`;
  name: string;
  symbol: string;
  tagline: string;
  creator: `0x${string}`;
  feeBps: number;
  platformFeeBps: number;
  minMint: bigint;
  horizon: number;
  tokens: `0x${string}`[];
  units: bigint[];
  holders: number;
  supply: bigint;
  createdAt: number;
  paused: boolean;
  mocks: (MockToken | undefined)[];
  symbols: string[];
  weights: number[];
  nav: number;
  tvl: number;
};

export function symbolOf(addr: string): string {
  return mockOf(addr)?.symbol ?? addr;
}

export function computeWeights(tokens: `0x${string}`[], units: bigint[], priceOf: (symbol: string) => number): { weights: number[]; nav: number } {
  const values = tokens.map((t, i) => {
    const sym = mockOf(t)?.symbol;
    const px = (sym && priceOf(sym)) || 0;
    return (Number(units[i] ?? 0n) / 1e8) * px;
  });
  const nav = values.reduce((a, b) => a + b, 0);
  const weights = values.map((v) => (nav > 0 ? (v / nav) * 100 : 0));
  return { weights, nav };
}

export function haulTypes(symbols: string[]): Set<string> {
  const types = new Set<string>(["stocks"]);
  const crypto = new Set(["MSTRc", "CRCLc", "HOODc", "SOFIc", "BMNRc", "PYPLc"]);
  const energy = new Set(["XOMc", "TSLAc", "RIVNc", "VSTc"]);
  const tech = new Set(["AAPLc","NVDAc","MSFTc","GOOGLc","AMZNc","METAc","NFLXc","AMDc","AVGOc","INTCc","ORCLc","PLTRc","CRWDc","ANETc","ANTc","APPc","CRMc","GTLBc","LRCXc","QCOMc","RDDTc","DJTc"]);
  if (symbols.some((s) => crypto.has(s))) types.add("crypto");
  if (symbols.some((s) => energy.has(s))) types.add("energy");
  if (symbols.some((s) => tech.has(s))) types.add("tech");
  return types;
}

export async function loadBacktest(view: HaulView): Promise<Backtest | null> {
  const holdings = view.symbols
    .map((s, i) => ({ ticker: underlyingTicker(s), weight: (view.weights[i] ?? 0) / 100 }))
    .filter((h) => h.weight > 0 && !h.ticker.startsWith("0x"));
  if (holdings.length < 2) return null;
  try {
    return await fetchBacktest(holdings);
  } catch {
    return null;
  }
}

export function priceMap(stocks: Stock[] | undefined): (symbol: string) => number {
  const m = new Map((stocks ?? []).map((s) => [s.symbol, s.nav_price || 0]));
  return (symbol) => m.get(symbol) || 0;
}
