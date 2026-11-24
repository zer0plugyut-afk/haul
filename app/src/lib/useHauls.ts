import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useReadContract, useReadContracts } from "wagmi";
import { haulAbi, haulFactoryAbi } from "../abi";
import { mockOf } from "../contracts";
import { useAddresses } from "./net";
import { fetchStocks, type Backtest, type Stock } from "./api";
import { computeWeights, loadBacktest, priceMap, type HaulView } from "./hauls";

export function useHauls() {
  const { factory } = useAddresses();
  const list = useReadContract({ address: factory, abi: haulFactoryAbi, functionName: "hauls" });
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
      const symbols = tokens.map((t) => mockOf(t)?.symbol ?? t);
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

  return { views, bts, loading: list.isLoading || meta.isLoading };
}

export function backtestReturn(bt: Backtest | null | undefined): number | null {
  if (!bt || bt.error) return null;
  const cagr = bt.cagr?.["5y"] ?? bt.cagr?.["3y"] ?? bt.cagr?.["1y"];
  if (cagr != null) return cagr;
  const w = bt.windows.at(-1);
  return w ? w.stats.totalReturn : null;
}

export function feesEarnedUsd(v: HaulView): number {
  return (v.feeBps / 10_000) * (Number(v.supply) / 1e18) * v.nav;
}
