import { useMemo, useState } from "react";
import type { Backtest, BacktestWindow } from "../lib/api";
import { assetColor, pct, tone, usd } from "../lib/format";
import { LineChart, type ChartLine } from "./LineChart";

export function BacktestView({ a, compact = false }: { a: Backtest; compact?: boolean }) {
  const windows = a.windows ?? [];
  const [key, setKey] = useState(windows.at(-1)?.key ?? "1y");
  const [monthly, setMonthly] = useState(false);
  const w = windows.find((x) => x.key === key) ?? windows.at(-1);
  if (!w) return <p className="fine">Backtest unavailable.</p>;

  return (
    <div className="space-y-6">
      <section className={`card space-y-5 ${compact ? "p-4 sm:p-5" : "card-pad"}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="seg" role="tablist" aria-label="Backtest window">
            {windows.map((x) => (
              <button key={x.key} type="button" role="tab" aria-selected={x.key === w.key} onClick={() => setKey(x.key)} className="seg-item">
                {x.label}
              </button>
            ))}
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[13px] font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
            <input type="checkbox" checked={monthly} onChange={(e) => setMonthly(e.target.checked)} className="check" />
            Show monthly-rebalanced line
          </label>
        </div>
        <GrowthChart w={w} monthly={monthly} height={compact ? 220 : 300} />
        <p className="fine">
          Historical, not a forecast. $1,000 bought on {w.start} at target weights and held. Dividends ignored; no fees.
          {monthly && " The dashed line resets to target weights each month. Hauls themselves are buy-and-hold."}
          {a.limitedBy && ` History starts ${a.limitedBy.since}: ${a.limitedBy.ticker} has no older prices.`}
        </p>
      </section>
      <StatRow a={a} w={w} compact={compact} />
      {!!(a.assetIds?.length || (w.assets && Object.keys(w.assets).length)) && (
        <section className={`card space-y-4 ${compact ? "p-4 sm:p-5" : "card-pad"}`}>
          <h2 className="text-[15px] font-semibold tracking-tight">Each asset, rebased to 100</h2>
          <AssetChart a={a} w={w} height={compact ? 200 : 260} />
        </section>
      )}
    </div>
  );
}

function GrowthChart({ w, monthly, height }: { w: BacktestWindow; monthly: boolean; height: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const i = hover ?? w.times.length - 1;
  const lines = useMemo(() => {
    const out: (ChartLine & { label: string })[] = [];
    if (w.btc) out.push({ id: "BTC", label: "BTC", color: "#f7931a", data: w.btc, dashed: true });
    if (w.spy) out.push({ id: "SPY", label: "SPY", color: "#5a6478", data: w.spy });
    if (monthly && w.monthly) out.push({ id: "monthly", label: "Monthly reset", color: "#7c3aed", data: w.monthly, dashed: true, width: 1 });
    out.push({ id: "basket", label: "Basket", color: "#0052FF", data: w.value, width: 2.4 });
    return out;
  }, [w, monthly]);
  const end = w.value[i] ?? 0;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <div className="label">$1,000 on {w.start} → {hover == null ? "today" : w.times[i]}</div>
          <div className="mt-2 flex items-baseline gap-3">
            <div className="num min-w-[6ch] text-[clamp(36px,5vw,52px)] font-semibold tracking-tight text-[var(--accent-fg)]">{usd(end)}</div>
            <span className={`badge ${end >= 1000 ? "badge-gain" : "badge-loss"}`}>{pct(end / 1000 - 1)}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {[...lines].reverse().map((l) => (
            <span key={l.id} className="chip">
              <span className="inline-block w-4" style={{ borderTop: l.dashed ? `2px dashed ${l.color}` : `2px solid ${l.color}` }} />
              {l.label} <span className="num text-[var(--foreground)]">{usd(l.data[i] ?? 0)}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="mt-5">
        <LineChart times={w.times} lines={lines} height={height} format={(v) => usd(v)} onHover={setHover} />
      </div>
    </div>
  );
}

function StatRow({ a, w, compact }: { a: Backtest; w: BacktestWindow; compact: boolean }) {
  const s = w.stats;
  const items: [string, React.ReactNode][] = [
    ["CAGR 1Y", <span key="1" className={tone(a.cagr["1y"] ?? null)}>{pct(a.cagr["1y"] ?? null)}</span>],
    ["CAGR 3Y", <span key="3" className={tone(a.cagr["3y"] ?? null)}>{pct(a.cagr["3y"] ?? null)}</span>],
    ["CAGR 5Y", <span key="5" className={tone(a.cagr["5y"] ?? null)}>{pct(a.cagr["5y"] ?? null)}</span>],
    [`Worst drop · ${w.label}`, <span key="d" className="text-loss">{pct(s.maxDrawdown, 0)}</span>],
    [`Volatility · ${w.label}`, pct(s.volatility, 0, false)],
    [`Sharpe (rf 0) · ${w.label}`, s.sharpe == null ? "—" : s.sharpe.toFixed(2)],
  ];
  return (
    <div>
      <div className={`stat-grid grid-cols-2 sm:grid-cols-3 ${compact ? "" : "lg:grid-cols-6"}`}>
        {items.map(([k, v]) => (
          <div key={k}>
            <div className="label">{k}</div>
            <div className="stat-value text-xl">{v}</div>
          </div>
        ))}
      </div>
      <p className="fine mt-3">Historical, not a forecast. CAGR shows — when the history is shorter than the window.</p>
    </div>
  );
}

function AssetChart({ a, w, height }: { a: Backtest; w: BacktestWindow; height: number }) {
  const [focus, setFocus] = useState<string | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const i = hover ?? w.times.length - 1;
  const ids = a.assetIds ?? Object.keys(w.assets ?? {});
  const basket = useMemo(() => w.value.map((v) => v / 10), [w]);
  const lines = useMemo(() => {
    const out: ChartLine[] = ids.map((id, k) => ({
      id,
      color: focus && focus !== id ? "#c5cad6" : assetColor(k),
      width: focus === id ? 2 : 1,
      data: w.assets?.[id] ?? [],
    }));
    out.sort((x, y) => Number(x.id === focus) - Number(y.id === focus));
    out.push({
      id: "basket",
      color: focus && focus !== "basket" ? "#99b6ff" : "#0052FF",
      width: 3,
      data: basket,
    });
    return out;
  }, [ids, w, focus, basket]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          aria-pressed={focus === "basket"}
          onClick={() => setFocus(focus === "basket" ? null : "basket")}
          className={`chip ${focus && focus !== "basket" ? "opacity-50" : ""}`}
        >
          <span className="inline-block h-2 w-2 rounded-full" style={{ background: "#0052FF" }} />
          Basket <span className="num text-[var(--foreground)]">{basket[i]?.toFixed(0)}</span>
        </button>
        {ids.map((id, k) => (
          <button
            key={id}
            type="button"
            aria-pressed={focus === id}
            onClick={() => setFocus(focus === id ? null : id)}
            className={`chip ${focus && focus !== id ? "opacity-50" : ""}`}
          >
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: assetColor(k) }} />
            {id} <span className="num text-[var(--foreground)]">{w.assets?.[id]?.[i]?.toFixed(0)}</span>
          </button>
        ))}
      </div>
      <div className="mt-4">
        <LineChart times={w.times} lines={lines} height={height} format={(v) => v.toFixed(0)} onHover={setHover} />
      </div>
      <p className="fine mt-2">Click an asset to highlight it. 100 = its price on {w.start}.</p>
    </div>
  );
}
