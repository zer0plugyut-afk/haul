import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { formatUnits, isAddress } from "viem";
import { useReadContract, useReadContracts } from "wagmi";
import { haulAbi } from "../abi";
import { BacktestView } from "../components/BacktestView";
import { BuyPanel } from "../components/BuyPanel";
import { ShareButton } from "../components/ShareCard";
import { StockLogo } from "../components/StockLogo";
import { MOCKS, MOCK_SYMBOLS, type MockSymbol } from "../contracts";
import { fetchBacktest, fetchStocks, isNavStale, underlyingTicker } from "../lib/api";
import { assetColor, feePct, horizonLabel, shortAddr, usd } from "../lib/format";

const MOCK_BY_ADDR = Object.fromEntries(MOCK_SYMBOLS.map((s) => [MOCKS[s].toLowerCase(), s])) as Record<string, MockSymbol>;

export function HaulPage() {
  const { address } = useParams();
  const haul = address && isAddress(address) ? (address as `0x${string}`) : undefined;
  const reads = useReadContracts({
    contracts: haul
      ? [
          { address: haul, abi: haulAbi, functionName: "name" },
          { address: haul, abi: haulAbi, functionName: "symbol" },
          { address: haul, abi: haulAbi, functionName: "tagline" },
          { address: haul, abi: haulAbi, functionName: "creator" },
          { address: haul, abi: haulAbi, functionName: "creatorFeeBps" },
          { address: haul, abi: haulAbi, functionName: "platformFeeBps" },
          { address: haul, abi: haulAbi, functionName: "minMint" },
          { address: haul, abi: haulAbi, functionName: "horizonYears" },
          { address: haul, abi: haulAbi, functionName: "tokens" },
          { address: haul, abi: haulAbi, functionName: "unitsPerHaul" },
          { address: haul, abi: haulAbi, functionName: "holderCount" },
          { address: haul, abi: haulAbi, functionName: "mintingPaused" },
          { address: haul, abi: haulAbi, functionName: "totalSupply" },
          { address: haul, abi: haulAbi, functionName: "balanceOf", args: [ /* filled below if we had creator - read later */ "0x0000000000000000000000000000000000000000"] },
        ]
      : [],
    query: { enabled: !!haul },
  });

  const name = (reads.data?.[0]?.result as string) || "Haul";
  const symbol = (reads.data?.[1]?.result as string) || "";
  const tagline = (reads.data?.[2]?.result as string) || "";
  const creator = reads.data?.[3]?.result as `0x${string}` | undefined;
  const feeBps = Number(reads.data?.[4]?.result ?? 50);
  const minMint = (reads.data?.[6]?.result as bigint) ?? 0n;
  const horizon = Number(reads.data?.[7]?.result ?? 0);
  const tokens = (reads.data?.[8]?.result as `0x${string}`[] | undefined) ?? [];
  const units = (reads.data?.[9]?.result as bigint[] | undefined) ?? [];
  const holders = Number(reads.data?.[10]?.result ?? 0);
  const paused = Boolean(reads.data?.[11]?.result);
  const supply = (reads.data?.[12]?.result as bigint) ?? 0n;

  const creatorBal = useReadContract({
    address: haul,
    abi: haulAbi,
    functionName: "balanceOf",
    args: creator ? [creator] : undefined,
    query: { enabled: !!haul && !!creator },
  });

  const symbols: string[] = tokens.map((t) => MOCK_BY_ADDR[t.toLowerCase()] ?? shortAddr(t));
  const stocks = useQuery({ queryKey: ["stocks"], queryFn: fetchStocks, staleTime: 60_000 });
  const navBySym = useMemo(() => new Map((stocks.data ?? []).map((s) => [s.symbol, s])), [stocks.data]);

  const weights = useMemo(() => {
    const values = tokens.map((t, i) => {
      const sym = MOCK_BY_ADDR[t.toLowerCase()];
      const nav = (sym && navBySym.get(sym)?.nav_price) || 0;
      const raw = Number(units[i] ?? 0n) / 1e8;
      return raw * nav;
    });
    const sum = values.reduce((a, b) => a + b, 0) || 1;
    return values.map((v) => (v / sum) * 100);
  }, [tokens, units, navBySym]);

  const backtest = useQuery({
    queryKey: ["bt", symbols.join(","), weights.join(",")],
    queryFn: () =>
      fetchBacktest(
        symbols
          .map((s, i) => ({ ticker: underlyingTicker(s), weight: (weights[i] ?? 0) / 100 }))
          .filter((h) => h.weight > 0 && !h.ticker.startsWith("0x")),
      ),
    enabled: symbols.length >= 2 && weights.every((w) => Number.isFinite(w)),
    staleTime: 5 * 60_000,
  });

  const stale = (stocks.data ?? []).some((s) => symbols.includes(s.symbol as string) && isNavStale(s.nav_price_updated_at));
  const creatorHoldPct = supply > 0n && creatorBal.data != null ? Number((creatorBal.data * 10000n) / supply) / 100 : 0;

  if (!haul) return <p>Not found.</p>;

  return (
    <div className="space-y-14">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
        <div className="min-w-0 space-y-7">
          <div className="rise flex flex-wrap items-center justify-between gap-3" style={{ "--i": 0 } as React.CSSProperties}>
            <span className="badge badge-live">Live</span>
            <ShareButton name={name} tagline={tagline} />
          </div>
          <div className="rise space-y-3" style={{ "--i": 1 } as React.CSSProperties}>
            <h1 className="display text-[clamp(40px,7vw,76px)]">{name}</h1>
            <p className="max-w-2xl text-lg leading-relaxed text-[var(--muted-foreground)]">{tagline}</p>
          </div>
          <dl className="rise stat-grid grid-cols-2 sm:grid-cols-5" style={{ "--i": 2 } as React.CSSProperties}>
            <Meta k="Creator"><Link className="text-[var(--accent-fg)] hover:underline" to={`/explore`}>{shortAddr(creator)}</Link></Meta>
            <Meta k="Fee">{feePct(feeBps)}</Meta>
            <Meta k="Horizon">{horizonLabel(horizon)}</Meta>
            <Meta k="Min buy">{usd(Number(formatUnits(minMint, 18)))}</Meta>
            <Meta k="Creator holds">{supply === 0n ? "—" : `${creatorHoldPct.toFixed(1)}%`}</Meta>
          </dl>
          <div className="rise space-y-3" style={{ "--i": 3 } as React.CSSProperties}>
            <div className="flex h-2.5 overflow-hidden rounded-full bg-[var(--muted)]">
              {symbols.map((s, i) => (
                <div key={s} className="h-full" style={{ width: `${weights[i] ?? 0}%`, background: assetColor(i) }} />
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {symbols.map((s, i) => (
                <span key={s} className="chip gap-1.5 pl-1.5">
                  {s.endsWith("c") && <StockLogo symbol={s} size={20} />}
                  <span className="text-[var(--foreground)]">{s}</span> {(weights[i] ?? 0).toFixed(0)}%
                </span>
              ))}
            </div>
          </div>
          {stale && (
            <p className="callout">
              Official NAV looks frozen (weekend or holiday). Display prices are the last published reference values, not a live
              execution price. On mainnet, minting would pause; Sepolia testnet minting still uses the last NAV so you can try the
              flow.
            </p>
          )}
        </div>
        {haul && (
          <div id="buy" className="space-y-3 lg:sticky lg:top-24 lg:self-start">
            <BuyPanel
              haul={haul}
              name={symbol || name}
              creatorFeeBps={feeBps}
              minMint={minMint}
              tokens={tokens}
              symbols={symbols}
              paused={paused}
            />
            <p className="fine px-1">
              Min buy {usd(Number(formatUnits(minMint, 18)))} · creator fee {feePct(feeBps)} + platform fee on buys · selling is free.
            </p>
          </div>
        )}
      </div>

      {backtest.data && !backtest.data.error && <BacktestView a={backtest.data} />}
      {backtest.data?.error && <p className="callout callout-warn">Backtest unavailable: {backtest.data.error}</p>}

      <section>
        <h2 className="mb-4 text-xl font-semibold tracking-tight">Holdings</h2>
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="text-left text-[var(--muted-foreground)]">
              <tr className="border-b border-[var(--border)]">
                <th className="px-4 py-3 font-medium">Stock</th>
                <th className="px-4 py-3 font-medium">Weight</th>
                <th className="px-4 py-3 font-medium">NAV</th>
                <th className="px-4 py-3 font-medium">Units / haul</th>
              </tr>
            </thead>
            <tbody>
              {symbols.map((s, i) => {
                const st = navBySym.get(s);
                return (
                  <tr key={s} className="border-b border-[var(--border)] last:border-0">
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-2 font-medium">
                        {s.endsWith("c") && <StockLogo symbol={s} size={22} />}
                        {s} <span className="fine font-normal">{st?.name}</span>
                      </span>
                    </td>
                    <td className="num px-4 py-3">{(weights[i] ?? 0).toFixed(1)}%</td>
                    <td className="num px-4 py-3">{st?.nav_price ? usd(st.nav_price) : "—"}</td>
                    <td className="num px-4 py-3">{units[i] != null ? formatUnits(units[i]!, 8) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-xl font-semibold tracking-tight">Holders</h2>
        <p className="fine">{holders} current holder{holders === 1 ? "" : "s"} · total supply {Number(formatUnits(supply, 18)).toFixed(2)} {symbol}</p>
      </section>
    </div>
  );
}

function Meta({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="label">{k}</dt>
      <dd className="num mt-1.5 truncate text-sm">{children}</dd>
    </div>
  );
}
