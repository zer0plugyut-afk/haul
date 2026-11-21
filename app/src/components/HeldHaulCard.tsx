import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { formatUnits } from "viem";
import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { haulAbi } from "../abi";
import { fetchBacktest, underlyingTicker } from "../lib/api";
import { friendlyError } from "../lib/errors";
import { assetColor, pct, tone, usd } from "../lib/format";
import { TokenLogo } from "./StockLogo";
import { TxAlert } from "./TxAlert";

export type HeldHaul = {
  address: `0x${string}`;
  name: string;
  symbol: string;
  balance: bigint;
  usd: number;
  tokens: `0x${string}`[];
  symbols: string[];
  weights: number[];
  paused: boolean;
};

function Spark({ data, up }: { data: number[]; up: boolean }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const span = Math.max(...data) - min || 1;
  const w = 108;
  const h = 36;
  const d = data
    .map((v, i) => `${i === 0 ? "M" : "L"}${((i / (data.length - 1)) * w).toFixed(2)},${(h - ((v - min) / span) * (h - 2) - 1).toFixed(2)}`)
    .join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible" aria-hidden>
      <path d={d} fill="none" stroke={up ? "var(--gain)" : "var(--loss)"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HeldHaulCard({ haul }: { haul: HeldHaul }) {
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const wait = useWaitForTransactionReceipt({ hash });
  const [err, setErr] = useState("");
  const bt = useQuery({
    queryKey: ["bt", haul.symbols.join(","), haul.weights.map((w) => w.toFixed(2)).join(",")],
    queryFn: () =>
      fetchBacktest(
        haul.symbols
          .map((s, i) => ({ ticker: underlyingTicker(s), weight: (haul.weights[i] ?? 0) / 100 }))
          .filter((h) => h.weight > 0 && !h.ticker.startsWith("0x")),
      ),
    staleTime: 5 * 60_000,
    enabled: haul.symbols.length >= 2,
  });
  const win = bt.data?.windows.find((w) => w.key === "3y") ?? bt.data?.windows.at(-1);
  const cagr = bt.data?.cagr?.["3y"] ?? win?.stats.cagr ?? null;
  const points = win?.value ?? [];
  const up = (cagr ?? 0) >= 0;
  const qty = Number(formatUnits(haul.balance, 18));
  const busy = isPending || wait.isLoading;

  const redeem = async () => {
    setErr("");
    try {
      await writeContractAsync({ address: haul.address, abi: haulAbi, functionName: "redeem", args: [haul.balance] });
    } catch (e) {
      setErr(friendlyError(e));
    }
  };

  return (
    <article className="card card-hover flex flex-col gap-4 p-5">
      <div className="flex items-start gap-3">
        <TokenLogo symbol={haul.symbol} address={haul.address} size={44} />
        <div className="min-w-0 flex-1">
          <div className="display text-[22px] leading-tight">{haul.name}</div>
          <div className="fine">{haul.symbol}</div>
        </div>
        <div className="text-right">
          <div className="num text-xl font-semibold tracking-tight">{qty.toFixed(2)}</div>
          <div className="fine">{haul.usd ? usd(haul.usd) : "—"}</div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex h-1.5 overflow-hidden rounded-full bg-[var(--muted)]" aria-hidden>
          {haul.symbols.map((s, i) => (
            <div key={s} className="h-full" style={{ width: `${haul.weights[i] ?? 0}%`, background: assetColor(i) }} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {haul.symbols.map((s, i) => (
            <span key={s} className="inline-flex items-center gap-1 text-[11px] text-[var(--muted-foreground)]">
              <TokenLogo symbol={s} address={haul.tokens[i]} size={18} className="ring-2 ring-white" />
              <span className="num">{(haul.weights[i] ?? 0).toFixed(0)}%</span>
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--muted)] px-3 py-2.5">
        <div>
          <div className="label">Backtest 3Y</div>
          <div className={`num mt-0.5 text-lg font-semibold ${cagr == null ? "text-[var(--muted-foreground)]" : tone(cagr)}`}>
            {cagr == null ? "—" : pct(cagr, 0)}
          </div>
        </div>
        {points.length > 1 && <Spark data={points} up={up} />}
      </div>

      <div className="flex flex-wrap gap-2">
        <Link to={`/h/${haul.address}#buy`} className="btn btn-primary !px-4 !py-2 text-sm">
          Buy
        </Link>
        <button type="button" className="btn btn-ghost !px-4 !py-2 text-sm" disabled={busy || haul.balance === 0n} onClick={redeem}>
          {busy ? "Redeeming…" : wait.isSuccess ? "Redeemed" : "Redeem"}
        </button>
        <Link to={`/h/${haul.address}`} className="btn btn-ghost !px-4 !py-2 text-sm">
          View
        </Link>
      </div>
      <TxAlert message={err} onDismiss={() => setErr("")} />
    </article>
  );
}
