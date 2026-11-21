export type Stock = {
  contract_address: string;
  symbol: string;
  name: string;
  decimals: number;
  icon_url?: string;
  total_supply?: number;
  isin?: string;
  multiplier?: number;
  description?: string;
  first_mint_date?: string;
  nav_price?: number;
  nav_price_updated_at?: string;
  nav_source?: "chainlink" | "yahoo";
};

export type BacktestWindow = {
  key: "1y" | "3y" | "5y";
  label: string;
  start: string;
  end: string;
  times: string[];
  value: number[];
  monthly: number[];
  spy: number[] | null;
  btc: number[] | null;
  assets: Record<string, number[]>;
  contributions: Record<string, number>;
  stats: {
    totalReturn: number;
    cagr: number | null;
    maxDrawdown: number;
    volatility: number;
    sharpe: number | null;
    days: number;
  };
};

export type Backtest = {
  error?: string;
  start: string;
  end: string;
  limitedBy: { ticker: string; since: string } | null;
  windows: BacktestWindow[];
  cagr: Partial<Record<"1y" | "3y" | "5y", number | null>>;
  assetIds: string[];
};

export function iconSrc(symbol: string) {
  return `/api/icon?symbol=${encodeURIComponent(symbol)}`;
}

export async function fetchStocks(): Promise<Stock[]> {
  const r = await fetch("/api/stocks");
  if (!r.ok) throw new Error("Failed to load stocks");
  const data = await r.json();
  return data.tokens as Stock[];
}

export async function fetchBacktest(holdings: { ticker: string; weight: number }[]): Promise<Backtest> {
  const q = holdings.map((h) => `${h.ticker}:${h.weight}`).join(",");
  const r = await fetch(`/api/backtest?holdings=${encodeURIComponent(q)}`);
  if (!r.ok) throw new Error("Failed to run backtest");
  return r.json();
}

export function underlyingTicker(symbol: string): string {
  return symbol.endsWith("c") ? symbol.slice(0, -1) : symbol;
}

export function isNavStale(updatedAt?: string, hours = 36): boolean {
  const day = new Date().getUTCDay();
  // Official equity NAVs do not refresh on Saturday or Sunday.
  if (day === 0 || day === 6) return true;
  if (!updatedAt) return true;
  const age = Date.now() - Date.parse(updatedAt);
  return !Number.isFinite(age) || age > hours * 3600 * 1000;
}
