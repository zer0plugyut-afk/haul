import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useReadContract, useReadContracts } from "wagmi";
import { haulAbi, haulFactoryAbi } from "../abi";
import { mockOf } from "../contracts";
import { useAddresses } from "./net";
import { fetchStocks, type Backtest, type Stock } from "./api";
import { computeWeights, loadBacktest, priceMap, type HaulView } from "./hauls";

const QUERY = { staleTime: 30_000, gcTime: 5 * 60_000, retry: 3, retryDelay: (i: number) => Math.min(1_000 * 2 ** i, 8_000) } as const;

export function useHauls() {
  const { factory, chainId } = useAddresses();
  const list = useReadContract({
    address: factory,
    abi: haulFactoryAbi,
    functionName: "hauls",
    chainId,
    query: QUERY,
  });
  const hauls = (list.data as `0x${string}`[] | undefined) ?? [];
  const meta = useReadContracts({
    contracts: hauls.flatMap((h) =>
      (
        [
          "name",
          "symbol",
          "tagline",
          "creator",
          "creatorFeeBps",
          "platformFeeBps",
          "minMint",
          "horizonYears",
          "tokens",
          "unitsPerHaul",
          "holderCount",
          "totalSupply",
          "createdAt",
          "mintingPaused",
          "targetWeightBps",
        ] as const
      ).map((functionName) => ({ address: h, abi: haulAbi, functionName, chainId }) as const),
    ),
    allowFailure: true,
    query: { ...QUERY, enabled: hauls.length > 0 },
  });
  const stocks = useQuery({ queryKey: ["stocks"], queryFn: fetchStocks, staleTime: 60_000 });
  const px = priceMap(stocks.data as Stock[] | undefined);

  const views: HaulView[] = useMemo(() => {
    const r = meta.data;
    if (!list.data || (hauls.length > 0 && !r)) return [];
    return hauls.map((h, i) => {
      const b = i * 15;
      const tokens = (r?.[b + 8]?.result as `0x${string}`[] | undefined) ?? [];
      const units = (r?.[b + 9]?.result as bigint[] | undefined) ?? [];
      const symbols = tokens.map((t) => mockOf(t)?.symbol ?? t);
      const computed = computeWeights(tokens, units, px);
      let { weights, nav } = computed;
      if (nav <= 0 || !weights.some((w) => w > 0)) {
        const targets = (r?.[b + 14]?.result as readonly (number | bigint)[] | undefined) ?? [];
        if (targets.length === tokens.length) weights = targets.map((b) => Number(b) / 100);
      }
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
        mocks: tokens.map((t) => mockOf(t)),
        symbols,
        weights,
        nav,
        tvl,
      };
    });
  }, [hauls, list.data, meta.data, stocks.data]);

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

  const listFailed = list.isError && !list.isFetching;
  const metaFailed = hauls.length > 0 && meta.isError && !meta.isFetching && !meta.data;
  const loading = (!list.isSuccess && !listFailed) || (hauls.length > 0 && !meta.data && !metaFailed);
  const error = listFailed || metaFailed ? (list.error ?? meta.error ?? new Error("Failed to load hauls")) : null;
  const refetch = () => {
    void list.refetch();
    void meta.refetch();
  };

  return { views, bts, loading, error, refetch };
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
