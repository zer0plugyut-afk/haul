import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { formatUnits, isAddress } from "viem";
import { useReadContract, useReadContracts } from "wagmi";
import { BacktestView } from "../components/BacktestView";
import { BuyPanel } from "../components/BuyPanel";
import { RebalanceCard } from "../components/RebalanceCard";
import { ShareButton } from "../components/ShareCard";
import { StockLogo } from "../components/StockLogo";
import { haulAbi, haulZapperAbi } from "../abi";
import { MAINNET_EXPLORER, mockOf } from "../contracts";
import { useAddresses } from "../lib/net";
import { fetchBacktest, fetchStocks, isNavStale, underlyingTicker, type Stock } from "../lib/api";
import { assetColor, compact, feePct, horizonLabel, shortAddr, usd } from "../lib/format";
import { fetchMeta } from "../lib/meta";

export function HaulPage() {
  const { zapper, explorer, network } = useAddresses();
  const mainnet = network === "mainnet";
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
          { address: haul, abi: haulAbi, functionName: "createdAt" },
        ]
      : [],
    query: { enabled: !!haul },
  });

  const name = (reads.data?.[0]?.result as string) || "Haul";
  const symbol = (reads.data?.[1]?.result as string) || "";
  const tagline = (reads.data?.[2]?.result as string) || "";
  const creator = reads.data?.[3]?.result as `0x${string}` | undefined;
  const feeBps = Number(reads.data?.[4]?.result ?? 50);
  const platformFeeBps = Number(reads.data?.[5]?.result ?? 0);
  const minMint = (reads.data?.[6]?.result as bigint) ?? 0n;
  const horizon = Number(reads.data?.[7]?.result ?? 0);
  const tokens = (reads.data?.[8]?.result as `0x${string}`[] | undefined) ?? [];
  const units = (reads.data?.[9]?.result as bigint[] | undefined) ?? [];
  const holders = Number(reads.data?.[10]?.result ?? 0);
  const paused = Boolean(reads.data?.[11]?.result);
  const supply = (reads.data?.[12]?.result as bigint) ?? 0n;
  const createdAt = Number(reads.data?.[13]?.result ?? 0);

  const creatorBal = useReadContract({
    address: haul,
    abi: haulAbi,
    functionName: "balanceOf",
    args: creator ? [creator] : undefined,
    query: { enabled: !!haul && !!creator },
  });

  const targets = useReadContract({
    address: haul,
    abi: haulAbi,
    functionName: "targetWeightBps",
    query: { enabled: !!haul },
  });
  const mintQuote = useReadContract({
    address: zapper,
    abi: haulZapperAbi,
    functionName: "quoteMint",
    args: haul ? [haul, 10n ** 18n] : undefined,
    query: { enabled: !!haul },
  });

  const mocks = tokens.map((t) => mockOf(t));
  const symbols: string[] = tokens.map((t, i) => mocks[i]?.symbol ?? shortAddr(t));
  const stocks = useQuery({ queryKey: ["stocks"], queryFn: fetchStocks, staleTime: 60_000 });
  const metaQ = useQuery({ queryKey: ["meta", haul], queryFn: () => fetchMeta(haul!), enabled: !!haul, staleTime: 30_000 });
  const thesis = metaQ.data;
  const navBySym = useMemo(() => new Map((stocks.data ?? []).map((s) => [s.symbol, s])), [stocks.data]);

  const values = tokens.map((t, i) => {
    const sym = mocks[i]?.symbol;
    const nav = (sym && navBySym.get(sym)?.nav_price) || 0;
    return (Number(units[i] ?? 0n) / 1e8) * nav;
  });
  const nav = values.reduce((a, b) => a + b, 0);
  const heldWeights = values.map((v) => (nav > 0 ? (v / nav) * 100 : 0));
  const targetWeights = (targets.data as readonly (number | bigint)[] | undefined)?.map((b) => Number(b) / 100);
  const weights =
    nav > 0 && heldWeights.some((w) => w > 0)
      ? heldWeights
      : targetWeights && targetWeights.length === symbols.length
        ? targetWeights
        : heldWeights;
  const tvl = (Number(supply) / 1e18) * nav;
  const mintUsd = mintQuote.data ? Number((mintQuote.data as readonly [bigint, bigint[]])[0]) / 1e6 : 0;
  const official = (s: string): Stock | undefined => navBySym.get(s);

  const backtest = useQuery({
    queryKey: ["bt", symbols.join(","), weights.map((w) => w.toFixed(3)).join(",")],
    queryFn: () =>
      fetchBacktest(
        symbols
          .map((s, i) => {
            const tw = targets.data as readonly number[] | undefined;
            const w = tw && tw.length === symbols.length ? Number(tw[i]) / 10000 : (weights[i] ?? 0) / 100;
            return { ticker: underlyingTicker(s), weight: w };
          })
          .filter((h) => h.weight > 0 && !h.ticker.startsWith("0x")),
      ),
    enabled: symbols.length >= 2 && weights.some((w) => w > 0),
    staleTime: 5 * 60_000,
  });

  const stale = (stocks.data ?? []).some((s) => symbols.includes(s.symbol) && s.nav_source === "chainlink" && isNavStale(s.nav_price_updated_at));
  const creatorHoldPct = supply > 0n && creatorBal.data != null ? Number((creatorBal.data * 10000n) / supply) / 100 : 0;
  const createdLabel = createdAt
    ? new Date(createdAt * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    : "—";

  if (!haul) return <p>Not found.</p>;

  return (
    <div className="space-y-14">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
        <div className="min-w-0 space-y-7">
          <div className="rise flex flex-wrap items-center justify-between gap-3" style={{ "--i": 0 } as React.CSSProperties}>
            <span className="badge badge-live">{mainnet ? "Live on Base" : "Live on Base Sepolia"}</span>
            <ShareButton name={name} tagline={tagline} />
          </div>
          <div className="rise space-y-3" style={{ "--i": 1 } as React.CSSProperties}>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex" aria-hidden>
                {symbols.slice(0, 6).map((s) => (
                  <StockLogo key={s} symbol={s} size={36} className="-mr-2 ring-2 ring-[var(--background)]" />
                ))}
              </div>
              <p className="label m-0">{symbol}</p>
            </div>
            <h1 className="display text-[clamp(40px,7vw,76px)]">{name}</h1>
            <p className="max-w-2xl text-lg leading-relaxed text-[var(--muted-foreground)]">{tagline}</p>
          </div>
          <dl className="rise stat-grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" style={{ "--i": 2 } as React.CSSProperties}>
            <Meta k="Held">{tvl ? usd(tvl, 0) : "—"}</Meta>
            <Meta k="Holders">{holders}</Meta>
            <Meta k="Fee">{feePct(feeBps)} + {feePct(platformFeeBps)}</Meta>
            <Meta k="Horizon">{horizonLabel(horizon, thesis?.horizon)}</Meta>
            <Meta k="Min buy">{usd(Number(formatUnits(minMint, 18)))}</Meta>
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
                  <StockLogo symbol={s} size={20} />
                  <span className="text-[var(--foreground)]">{s}</span> {(weights[i] ?? 0).toFixed(0)}%
                </span>
              ))}
            </div>
            <p className="fine">
              Created {createdLabel} UTC · creator {shortAddr(creator)} holds {supply === 0n ? "—" : `${creatorHoldPct.toFixed(1)}%`} · supply{" "}
              <span className="num">{Number(formatUnits(supply, 18)).toFixed(2)}</span> ·{" "}
              <a className="text-[var(--accent-fg)] hover:underline" href={`${explorer}/address/${haul}`} target="_blank" rel="noreferrer">
                {mainnet ? "Base contract" : "Sepolia contract"}
              </a>
            </p>
          </div>
          {stale && (
            <p className="callout">
              Official NAV looks frozen (weekend or holiday). Display prices are the last published reference values, not a live
              execution price.
              {mainnet
                ? " Minting uses the last published reference prices."
                : " On mainnet, minting would pause; Sepolia testnet minting still uses the last NAV so you can try the flow."}
            </p>
          )}
        </div>
        <div id="buy" className="space-y-3 lg:sticky lg:top-24 lg:self-start">
          <div className="card flex items-end justify-between gap-3 px-5 py-4">
            <div>
              <div className="label">NAV per token</div>
              <div className="num mt-1 text-[28px] font-semibold tracking-tight text-[var(--accent-fg)]">{nav ? usd(nav) : "…"}</div>
            </div>
            <div className="text-right">
              <div className="num text-sm font-medium">{mintUsd ? usd(mintUsd) : "…"}</div>
              <div className="fine">Mint price</div>
              <div className={`num mt-1 text-sm font-medium ${mintUsd && nav && mintUsd >= nav ? "text-gain" : mintUsd && nav ? "text-loss" : ""}`}>
                {mintUsd && nav ? `${mintUsd >= nav ? "+" : ""}${(((mintUsd - nav) / nav) * 100).toFixed(2)}% vs NAV` : "…"}
              </div>
            </div>
          </div>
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
            {mainnet
              ? "Names, icons and prices come from Coinbase's official B20 list on Base. This haul holds official B20s. Redeem is always in-kind, never USDC."
              : "Names, icons and prices come from Coinbase's official B20 list on Base. These Sepolia tokens are mocks of those contracts. Redeem is always in-kind, never USDC."}
          </p>
        </div>
      </div>

      <RebalanceCard haul={haul} symbols={symbols} />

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
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Units / haul</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Mainnet B20</th>
              </tr>
            </thead>
            <tbody>
              {symbols.map((s, i) => {
                const st = official(s);
                const mock = mocks[i];
                const source = st?.nav_source === "yahoo" ? "Yahoo close" : st?.nav_price ? "Coinbase NAV" : "—";
                return (
                  <tr key={s} className="border-b border-[var(--border)] last:border-0">
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-2 font-medium">
                        <StockLogo symbol={s} size={22} />
                        <span>
                          {s}
                          <span className="fine ml-1.5 font-normal">{st?.name ?? mock?.name}</span>
                        </span>
                      </span>
                    </td>
                    <td className="num px-4 py-3">{(weights[i] ?? 0).toFixed(1)}%</td>
                    <td className="num px-4 py-3">
                      {st?.nav_price ? usd(st.nav_price) : "—"}
                      <span className="fine ml-1">{source}</span>
                    </td>
                    <td className="num px-4 py-3">{units[i] != null ? formatUnits(units[i]!, 8) : "—"}</td>
                    <td className="hidden px-4 py-3 md:table-cell">
                      {mock?.mainnet ? (
                        <a
                          className="num text-xs text-[var(--accent-fg)] hover:underline"
                          href={`${MAINNET_EXPLORER}/token/${mock.mainnet}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {shortAddr(mock.mainnet)}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="fine mt-3">
          On-chain mock names may still say “(Testnet Mock)”. The UI always shows the official Coinbase name, icon and 8-decimal
          symbol via the mainnet mapping.
        </p>
      </section>

      {(thesis?.thesis || thesis?.risks || (thesis?.why && Object.keys(thesis.why).length > 0)) && (
        <section className="grid gap-6 lg:grid-cols-2">
          {thesis?.thesis && (
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight">Thesis</h2>
              <p className="max-w-2xl text-[15px] leading-relaxed text-[var(--muted-foreground)]">{thesis.thesis}</p>
              {symbols.map((s) =>
                thesis.why?.[s]?.trim() ? (
                  <p key={s} className="text-[15px] leading-relaxed text-[var(--muted-foreground)]">
                    <span className="font-medium text-[var(--foreground)]">Why {s}</span>
                    {mocks[symbols.indexOf(s)] || official(s)?.name ? ` · ${official(s)?.name ?? mocks[symbols.indexOf(s)]?.name}` : ""}
                    : {thesis.why[s]}
                  </p>
                ) : null,
              )}
            </div>
          )}
          {thesis?.risks && (
            <div className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight">Risks</h2>
              <p className="max-w-2xl text-[15px] leading-relaxed text-[var(--muted-foreground)]">{thesis.risks}</p>
            </div>
          )}
        </section>
      )}

      <section>
        <h2 className="mb-2 text-xl font-semibold tracking-tight">Holders</h2>
        <p className="fine">
          {holders} current holder{holders === 1 ? "" : "s"} · total supply {Number(formatUnits(supply, 18)).toFixed(2)} {symbol} ·{" "}
          {tvl ? `${compact(tvl)} held` : "nothing held yet"}
        </p>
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
