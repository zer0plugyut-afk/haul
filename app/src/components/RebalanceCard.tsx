import { useState } from "react";
import { useAccount, useReadContracts, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { haulAbi } from "../abi";
import { useAddresses } from "../lib/net";
import { friendlyError } from "../lib/errors";
import { ConnectButton } from "./ConnectButton";
import { StockLogo } from "./StockLogo";
import { TxAlert } from "./TxAlert";

export function RebalanceCard({
  haul,
  symbols,
}: {
  haul: `0x${string}`;
  symbols: string[];
}) {
  const { explorer } = useAddresses();
  const { address } = useAccount();
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash });
  const [err, setErr] = useState("");

  const reads = useReadContracts({
    contracts: [
      { address: haul, abi: haulAbi, functionName: "targetWeightBps" },
      { address: haul, abi: haulAbi, functionName: "currentWeightBps" },
      { address: haul, abi: haulAbi, functionName: "driftBandBps" },
      { address: haul, abi: haulAbi, functionName: "maxDriftBps" },
      { address: haul, abi: haulAbi, functionName: "canRebalance" },
      { address: haul, abi: haulAbi, functionName: "lastRebalanceAt" },
    ],
    query: { refetchInterval: 15_000 },
  });

  const target = (reads.data?.[0]?.result as readonly number[] | undefined)?.map(Number) ?? [];
  const current = (reads.data?.[1]?.result as readonly number[] | undefined)?.map(Number) ?? [];
  const band = Number(reads.data?.[2]?.result ?? 0);
  const drift = Number(reads.data?.[3]?.result ?? 0);
  const eligible = Boolean(reads.data?.[4]?.result);
  const lastAt = Number(reads.data?.[5]?.result ?? 0);
  if (!target.length) return null;

  const driftPct = drift / 100;
  const bandPct = band / 100;
  const drifted = eligible;

  const run = async () => {
    setErr("");
    try {
      await writeContractAsync({ address: haul, abi: haulAbi, functionName: "rebalance" });
    } catch (e) {
      setErr(friendlyError(e));
    }
  };

  return (
    <section className="card card-pad space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Weights</h2>
          <p className="fine mt-1">
            Target mix is frozen. Anyone can rebalance when a name drifts by {bandPct.toFixed(1)}% or more. The
            caller is paid a 0.10% USDC keeper reward from the trade.
          </p>
        </div>
        <span className={`badge ${drifted ? "badge-loss" : "badge-live"}`}>
          {drifted ? `Drifted ${driftPct.toFixed(1)}%` : `In band · ${driftPct.toFixed(1)}% / ${bandPct.toFixed(1)}%`}
        </span>
      </div>

      <div className="space-y-3">
        {symbols.map((s, i) => {
          const t = (target[i] ?? 0) / 100;
          const c = (current[i] ?? 0) / 100;
          const delta = c - t;
          return (
            <div key={s} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0">
                <div className="mb-1 flex items-center justify-between gap-2 text-[13px]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <StockLogo symbol={s} size={18} />
                    {s}
                  </span>
                  <span className="num text-[var(--muted-foreground)]">
                    {c.toFixed(1)}% now · {t.toFixed(1)}% target
                    <span className={delta === 0 ? "" : delta > 0 ? " text-[var(--gain)]" : " text-[var(--loss)]"}>
                      {` · ${delta > 0 ? "+" : ""}${delta.toFixed(1)}`}
                    </span>
                  </span>
                </div>
                <div className="relative h-2 rounded-full bg-[var(--muted)]">
                  <div className="absolute inset-y-0 left-0 rounded-full bg-[#0052FF]/35" style={{ width: `${Math.min(100, t)}%` }} />
                  <div className="absolute inset-y-0 left-0 rounded-full bg-[#0052FF]" style={{ width: `${Math.min(100, c)}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {lastAt > 0 && (
        <p className="fine">
          Last rebalance{" "}
          {new Date(lastAt * 1000).toLocaleString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}{" "}
          UTC
        </p>
      )}

      {err && <TxAlert message={err} onDismiss={() => setErr("")} />}
      <div className="flex flex-col items-start gap-3">
        {!address ? (
          <ConnectButton />
        ) : (
          <button
            type="button"
            className="pill-cta inline-flex h-11 items-center justify-center rounded-full px-5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!eligible || isPending || receipt.isLoading}
            onClick={() => void run()}
          >
            {isPending || receipt.isLoading ? "Rebalancing…" : eligible ? "Rebalance" : "Rebalance (in band)"}
          </button>
        )}
        {hash && (
          <a className="fine text-[var(--accent-fg)] hover:underline" href={`${explorer}/tx/${hash}`} target="_blank" rel="noreferrer">
            View transaction
          </a>
        )}
      </div>
    </section>
  );
}
