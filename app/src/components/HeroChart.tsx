import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchBacktest, underlyingTicker, type BacktestWindow } from "../lib/api";
import { assetColor, pct, usd } from "../lib/format";
import { type HaulView } from "../lib/hauls";
import { TokenLogo } from "./StockLogo";

/** Mag 5 weights — used until a live haul is ready, and as a fallback basket. */
const EXAMPLE = [
  { symbol: "NVDAc", weight: 0.2 },
  { symbol: "AAPLc", weight: 0.25 },
  { symbol: "MSFTc", weight: 0.25 },
  { symbol: "GOOGLc", weight: 0.2 },
  { symbol: "TSLAc", weight: 0.1 },
];

function rebase(data: number[], to = 1000) {
  const start = data.find((n) => Number.isFinite(n) && n !== 0) ?? 0;
  if (!start) return data.map(() => to);
  return data.map((n) => (n / start) * to);
}

function monthLabel(iso?: string) {
  if (!iso) return "";
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 7);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

function holdingsOf(view?: HaulView | null) {
  if (view && view.symbols.length >= 2) {
    const rows = view.symbols
      .map((s, i) => ({ symbol: s, ticker: underlyingTicker(s), weight: (view.weights[i] ?? 0) / 100 }))
      .filter((h) => h.weight > 0 && !h.ticker.startsWith("0x"));
    if (rows.length >= 2) return { name: view.name || "Haul", rows, live: true };
  }
  return {
    name: "Mag 5",
    rows: EXAMPLE.map((e) => ({ symbol: e.symbol, ticker: underlyingTicker(e.symbol), weight: e.weight })),
    live: false,
  };
}

/**
 * Hero basket chart: $1,000 in a haul, SVG lines per stock with end labels,
 * a dashed $1,000 baseline, and logo chips. Uses the live backtest API when
 * a haul is available; otherwise an official-weight Mag 5 example.
 */
export function HeroChart({ view }: { view?: HaulView | null }) {
  const basket = holdingsOf(view);
  const q = useQuery({
    queryKey: ["hero-backtest", basket.name, basket.rows.map((r) => `${r.ticker}:${r.weight}`).join(",")],
    queryFn: () => fetchBacktest(basket.rows.map((r) => ({ ticker: r.ticker, weight: r.weight }))),
    staleTime: 60_000,
    retry: 1,
  });

  const window: BacktestWindow | undefined =
    q.data?.windows.find((w) => w.key === "5y") ?? q.data?.windows.at(-1) ?? undefined;

  if (q.isLoading || (!window && q.isFetching)) {
    return <div className="hero-chart-skel h-[420px] w-full animate-pulse rounded-3xl bg-[var(--blue-50)]" aria-hidden />;
  }

  if (!window || !window.value?.length) {
    return (
      <div className="rounded-3xl border border-[var(--line)] bg-white px-5 py-8 text-sm text-[var(--muted-foreground)]">
        Historical prices are unavailable right now. The chart will fill in when the backtest feed responds.
      </div>
    );
  }

  return <HeroChartReady name={basket.name} window={window} symbols={basket.rows.map((r) => r.symbol)} real={Boolean(q.data) && !q.data?.error} />;
}

function HeroChartReady({
  name,
  window: w,
  symbols,
  real,
}: {
  name: string;
  window: BacktestWindow;
  symbols: string[];
  real: boolean;
}) {
  const series = useMemo(() => {
    const basket = rebase(w.value, 1000);
    const assets = symbols
      .map((symbol, i) => {
        const ticker = underlyingTicker(symbol);
        const raw = w.assets?.[ticker] ?? w.assets?.[symbol] ?? w.assets?.[ticker.toUpperCase()];
        if (!raw?.length) return null;
        return { symbol, ticker, color: assetColor(i + 1), data: rebase(raw, 1000) };
      })
      .filter((a): a is { symbol: string; ticker: string; color: string; data: number[] } => !!a);
    return { basket, assets };
  }, [w, symbols]);

  const end = series.basket.at(-1) ?? 1000;
  const pad = { t: 16, r: 78, b: 28, l: 8 };
  const width = 860;
  const height = 340;
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const vals = [...series.basket, ...series.assets.flatMap((a) => a.data), 1000];
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const x = (i: number, n: number) => pad.l + (i / Math.max(n - 1, 1)) * innerW;
  const y = (v: number) => pad.t + (1 - (v - min) / span) * innerH;
  const path = (data: number[]) =>
    data.map((v, i) => `${i === 0 ? "M" : "L"}${x(i, data.length).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");

  return (
    <div className="hero-chart">
      <p className="text-sm text-[var(--muted-foreground)]">
        $1,000 in {name} on {monthLabel(w.start)}
      </p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <div className="num text-[clamp(2.4rem,5vw,3.6rem)] font-semibold tracking-tight text-[var(--foreground)]">
          $1,000 <span className="text-[var(--muted-foreground)] font-medium">→</span> {usd(end)}
        </div>
        <span className={`badge ${end >= 1000 ? "badge-gain" : "badge-loss"}`}>{pct(end / 1000 - 1)}</span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="mt-3 h-auto w-full overflow-visible" role="img" aria-label={`$1,000 in ${name} growing to ${usd(end)}`}>
        <line
          x1={pad.l}
          x2={width - pad.r}
          y1={y(1000)}
          y2={y(1000)}
          stroke="var(--muted-foreground)"
          strokeWidth="1.25"
          strokeDasharray="5 6"
          opacity="0.55"
        />
        <text x={pad.l} y={y(1000) - 6} fontSize="11" fill="var(--muted-foreground)" fontFamily="IBM Plex Mono, monospace">
          $1,000
        </text>
        {series.assets.map((a) => {
          const last = a.data.at(-1) ?? 1000;
          return (
            <g key={a.ticker}>
              <path d={path(a.data)} fill="none" stroke={a.color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
              <text
                x={width - pad.r + 8}
                y={y(last) + 4}
                fontSize="12"
                fontWeight="600"
                fill={a.color}
                fontFamily="Outfit, sans-serif"
              >
                {a.ticker}
              </text>
            </g>
          );
        })}
        <path d={path(series.basket)} fill="none" stroke="#0052FF" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
        <text
          x={width - pad.r + 8}
          y={y(end) + 4}
          fontSize="12"
          fontWeight="700"
          fill="#0052FF"
          fontFamily="Outfit, sans-serif"
        >
          Haul
        </text>
      </svg>

      <div className="mt-3 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-2.5 py-1 text-[12px]">
          <span className="h-1.5 w-3 rounded-full bg-[#0052FF]" />
          <span className="font-medium">Haul</span>
          <span className="num text-[var(--foreground)]">{pct(end / 1000 - 1)}</span>
        </span>
        {series.assets.map((a) => {
          const last = a.data.at(-1) ?? 1000;
          return (
            <span key={a.ticker} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-2.5 py-1 text-[12px]">
              <TokenLogo symbol={a.symbol} size={16} className="!ring-0" />
              <span className="font-medium">{a.ticker}</span>
              <span className="num" style={{ color: last >= 1000 ? "var(--gain)" : "var(--loss)" }}>
                {pct(last / 1000 - 1)}
              </span>
            </span>
          );
        })}
      </div>
      <p className="fine mt-3">
        {real
          ? "Real prices. Historical, not a forecast. Dividends and fees ignored."
          : "Illustrative example data, not a forecast."}
      </p>
    </div>
  );
}
