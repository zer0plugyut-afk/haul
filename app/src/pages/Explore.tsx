import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useReadContract, useReadContracts } from "wagmi";
import { CirclePlus } from "kubai-icons-react";
import { haulAbi, haulFactoryAbi } from "../abi";
import { HaulCard } from "../components/HaulCard";
import { fetchStocks, type Backtest, type Stock } from "../lib/api";
import { FACTORY_ADDRESS, MOCK_BY_SEPOLIA } from "../contracts";
import { feePct } from "../lib/format";
import { computeWeights, haulTypes, loadBacktest, priceMap, type HaulView } from "../lib/hauls";

const TABS = [
  { id: "trending", label: "Trending" },
  { id: "top", label: "Top performers" },
  { id: "held", label: "Most held" },
  { id: "new", label: "New" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const KINDS = [
  { id: "all", label: "All" },
  { id: "tech", label: "Tech" },
  { id: "crypto", label: "Crypto-adjacent" },
  { id: "energy", label: "Auto & energy" },
] as const;

const FEES = [null, 0, 25, 50] as const;

export function Explore() {
  const [sp, setSp] = useSearchParams();
  const tab = (TABS.find((t) => t.id === sp.get("tab"))?.id ?? "trending") as Tab;
  const kind = KINDS.find((k) => k.id === sp.get("kind"))?.id ?? "all";
  const feeRaw = sp.get("fee");
  const fee = feeRaw != null && FEES.includes(Number(feeRaw) as never) ? Number(feeRaw) : null;

  const patch = (p: { tab?: Tab; kind?: string; fee?: number | null }) => {
    const next = new URLSearchParams(sp);
    const t = p.tab ?? tab;
    const k = p.kind ?? kind;
    const f = p.fee === undefined ? fee : p.fee;
    if (t === "trending") next.delete("tab"); else next.set("tab", t);
    if (k === "all") next.delete("kind"); else next.set("kind", k);
    if (f == null) next.delete("fee"); else next.set("fee", String(f));
    setSp(next, { replace: true });
  };

  const count = useReadContract({ address: FACTORY_ADDRESS, abi: haulFactoryAbi, functionName: "haulCount" });
  const list = useReadContract({ address: FACTORY_ADDRESS, abi: haulFactoryAbi, functionName: "hauls" });
  const hauls = (list.data as `0x${string}`[] | undefined) ?? [];
  const meta = useReadContracts({
    contracts: hauls.flatMap((h) => [
      { address: h, abi: haulAbi, functionName: "name" } as const,
      { address: h, abi: haulAbi, functionName: "symbol" } as const,
      { address: h, abi: haulAbi, functionName: "tagline" } as const,
      { address: h, abi: haulAbi, functionName: "creator" } as const,
      { address: h, abi: haulAbi, functionName: "creatorFeeBps" } as const,
      { address: h, abi: haulAbi, functionName: "platformFeeBps" } as const,
      { address: h, abi: haulAbi, functionName: "minMint" } as const,
      { address: h, abi: haulAbi, functionName: "horizonYears" } as const,
      { address: h, abi: haulAbi, functionName: "tokens" } as const,
      { address: h, abi: haulAbi, functionName: "unitsPerHaul" } as const,
      { address: h, abi: haulAbi, functionName: "holderCount" } as const,
      { address: h, abi: haulAbi, functionName: "totalSupply" } as const,
      { address: h, abi: haulAbi, functionName: "createdAt" } as const,
      { address: h, abi: haulAbi, functionName: "mintingPaused" } as const,
    ]),
    query: { enabled: hauls.length > 0 },
  });
  const stocks = useQuery({ queryKey: ["stocks"], queryFn: fetchStocks, staleTime: 60_000 });
  const px = priceMap(stocks.data as Stock[] | undefined);

  const views: HaulView[] = useMemo(() => {
    const r = meta.data;
    return hauls.map((h, i) => {
      const b = i * 14;
      const tokens = (r?.[b + 8]?.result as `0x${string}`[] | undefined) ?? [];
      const units = (r?.[b + 9]?.result as bigint[] | undefined) ?? [];
      const symbols = tokens.map((t) => MOCK_BY_SEPOLIA[t.toLowerCase()]?.symbol ?? t);
      const { weights, nav } = computeWeights(tokens, units, px);
      const supply = (r?.[b + 11]?.result as bigint) ?? 0n;
      const tvl = (Number(supply) / 1e18) * nav;
      return {
        address: h,
        name: (r?.[b]?.result as string) || "Haul",
        symbol: (r?.[b + 1]?.result as string) || "",
        tagline: (r?.[b + 2]?.result as string) || "",
        creator: (r?.[b + 3]?.result as `0x${string}`) || "0x0000000000000000000000000000000000000000",
        feeBps: Number(r?.[b + 4]?.result ?? 0),
        platformFeeBps: Number(r?.[b + 5]?.result ?? 0),
        minMint: (r?.[b + 6]?.result as bigint) ?? 0n,
        horizon: Number(r?.[b + 7]?.result ?? 0),
        tokens,
        units,
        holders: Number(r?.[b + 10]?.result ?? 0),
        supply,
        createdAt: Number(r?.[b + 12]?.result ?? 0),
        paused: Boolean(r?.[b + 13]?.result),
        mocks: tokens.map((t) => MOCK_BY_SEPOLIA[t.toLowerCase()]),
        symbols,
        weights,
        nav,
        tvl,
      };
    });
  }, [hauls, meta.data, stocks.data]);

  const [bts, setBts] = useState<Record<string, Backtest | null>>({});
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(views.map(async (v) => [v.address, await loadBacktest(v)] as const));
      if (!cancelled) setBts(Object.fromEntries(entries));
    })();
    return () => {
      cancelled = true;
    };
  }, [views.map((v) => v.address + v.nav.toFixed(2)).join("|")]);

  const filtered = views.filter((v) => {
    if (fee != null && v.feeBps > fee) return false;
    if (kind === "all") return true;
    return haulTypes(v.symbols).has(kind);
  });

  const cards = [...filtered];
  let note: string | null = null;
  if (tab === "trending") {
    cards.sort((a, b) => b.tvl - a.tvl || b.createdAt - a.createdAt);
    if (cards.every((c) => c.tvl === 0)) note = "Nothing is held yet. Sorted by newest until money moves.";
  } else if (tab === "top") {
    cards.sort((a, b) => {
      const ca = bts[a.address]?.cagr?.["3y"] ?? bts[a.address]?.windows.at(-1)?.stats.totalReturn ?? -Infinity;
      const cb = bts[b.address]?.cagr?.["3y"] ?? bts[b.address]?.windows.at(-1)?.stats.totalReturn ?? -Infinity;
      return (cb as number) - (ca as number);
    });
  } else if (tab === "held") {
    cards.sort((a, b) => b.tvl - a.tvl || b.holders - a.holders);
  } else {
    cards.sort((a, b) => b.createdAt - a.createdAt);
  }

  void count.data;

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <p className="label">Explore · tokenized stocks on Base</p>
        <h1 className="display text-[clamp(40px,7vw,72px)] leading-[0.95]">
          Pack it. Hold it. <em className="not-italic text-[var(--accent-fg)]">Your keys.</em>
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-[var(--muted-foreground)]">
          Creator-made hauls of Coinbase tokenized stocks. Mint a fully-backed basket in one go. Every component sits in the vault
          until you redeem.
        </p>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <nav className="seg" aria-label="Explore tabs">
          {TABS.map((t) => (
            <button key={t.id} type="button" className="seg-item" aria-selected={tab === t.id} onClick={() => patch({ tab: t.id })}>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:gap-x-5">
          <FilterGroup label="Type">
            {KINDS.map((k) => (
              <Chip key={k.id} on={kind === k.id} onClick={() => patch({ kind: k.id })}>
                {k.label}
              </Chip>
            ))}
          </FilterGroup>
          <FilterGroup label="Max fee">
            {FEES.map((f) => (
              <Chip key={String(f)} on={fee === f} onClick={() => patch({ fee: f })}>
                {f == null ? "Any" : feePct(f)}
              </Chip>
            ))}
          </FilterGroup>
        </div>
      </div>

      {note && <p className="fine">{note}</p>}

      {meta.isLoading || list.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card h-72 animate-pulse bg-[var(--muted)]" />
          ))}
        </div>
      ) : cards.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cards.map((c, i) => (
            <HaulCard key={c.address} haul={c} backtest={bts[c.address]} i={i} />
          ))}
        </div>
      ) : (
        <div className="card card-pad space-y-3">
          <h2 className="text-xl font-semibold">Nothing here yet</h2>
          <p className="text-[var(--muted-foreground)]">No hauls match these filters.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => patch({ tab: "new", kind: "all", fee: null })}>
              See newest
            </button>
            <Link to="/create" className="btn btn-primary">
              <CirclePlus size={18} variant="color" color="#0052FF" trigger="parent" /> Make one
            </Link>
          </div>
        </div>
      )}

      <p className="fine">
        Live = buy-and-hold since the haul was minted, on last published reference prices. Backtest = historical, not a forecast.
        Held and holders are read on-chain. Prices come from Coinbase&apos;s Chainlink NAV, or a Yahoo last close when the NAV is
        unpublished.
      </p>
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="label mr-1">{label}</span>
      {children}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className={`chip ${on ? "chip-on" : ""}`} aria-current={on ? "true" : undefined} onClick={onClick}>
      {children}
    </button>
  );
}
