import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useReadContract, useReadContracts } from "wagmi";
import { haulAbi, haulFactoryAbi } from "../abi";
import { FACTORY_ADDRESS } from "../contracts";
import { fetchStocks } from "../lib/api";
import { feePct, shortAddr } from "../lib/format";
import { StockLogo } from "../components/StockLogo";

export function Explore() {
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
      { address: h, abi: haulAbi, functionName: "tokens" } as const,
      { address: h, abi: haulAbi, functionName: "unitsPerHaul" } as const,
      { address: h, abi: haulAbi, functionName: "holderCount" } as const,
    ]),
    query: { enabled: hauls.length > 0 },
  });
  const stocks = useQuery({ queryKey: ["stocks"], queryFn: fetchStocks, staleTime: 60_000 });
  const symbolByMock = useMemo(() => {
    const map = new Map<string, string>();
    // sepolia mocks are mapped in contracts; mainnet addresses come from the API
    return map;
  }, [stocks.data]);
  void symbolByMock;
  void count.data;

  const cards = hauls.map((h, i) => {
    const base = i * 8;
    const r = meta.data;
    return {
      address: h,
      name: (r?.[base]?.result as string) || "Haul",
      symbol: (r?.[base + 1]?.result as string) || "",
      tagline: (r?.[base + 2]?.result as string) || "",
      creator: (r?.[base + 3]?.result as string) || "",
      fee: Number(r?.[base + 4]?.result ?? 0),
      tokens: (r?.[base + 5]?.result as `0x${string}`[] | undefined) ?? [],
      holders: Number(r?.[base + 7]?.result ?? 0),
    };
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Explore</p>
          <h1 className="display mt-2 text-5xl sm:text-6xl">Hauls</h1>
          <p className="mt-3 max-w-xl text-[var(--muted-foreground)]">Fully-backed baskets of Coinbase tokenized stocks, minted on Base.</p>
        </div>
        <Link to="/create" className="btn btn-primary">Create a haul</Link>
      </div>
      {cards.length === 0 && (
        <div className="card card-pad">
          <p className="text-[var(--muted-foreground)]">No hauls yet. Be the first to pack one.</p>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <Link key={c.address} to={`/h/${c.address}`} className="card card-pad space-y-3 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">{c.name}</h2>
                <p className="fine">{c.symbol} · {feePct(c.fee)} creator fee · {c.holders} holders</p>
              </div>
            </div>
            {c.tagline && <p className="text-sm text-[var(--muted-foreground)]">{c.tagline}</p>}
            <p className="fine">Creator {shortAddr(c.creator)}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
