import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatUnits } from "viem";
import { useQuery } from "@tanstack/react-query";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { haulAbi, haulFactoryAbi, mockStockAbi } from "../abi";
import { ConnectButton } from "../components/ConnectButton";
import { FaucetButton } from "../components/FaucetButton";
import { HeldHaulCard } from "../components/HeldHaulCard";
import { TokenLogo } from "../components/StockLogo";
import { MOCK_LIST, USDC_DECIMALS, mockOf, tokenAddress } from "../contracts";
import { useAddresses } from "../lib/net";
import { fetchStocks } from "../lib/api";
import { usd } from "../lib/format";
import { computeWeights, priceMap } from "../lib/hauls";

export function Portfolio() {
  const { factory, usdc, network } = useAddresses();
  const { address } = useAccount();
  const [tab, setTab] = useState<"hauls" | "tokens">("hauls");
  const stocks = useQuery({ queryKey: ["stocks"], queryFn: fetchStocks, staleTime: 60_000 });
  const px = useMemo(() => priceMap(stocks.data), [stocks.data]);

  const list = useReadContract({ address: factory, abi: haulFactoryAbi, functionName: "hauls" });
  const hauls = (list.data as `0x${string}`[] | undefined) ?? [];
  const haulReads = useReadContracts({
    contracts: address
      ? hauls.flatMap((h) => [
          { address: h, abi: haulAbi, functionName: "balanceOf", args: [address] } as const,
          { address: h, abi: haulAbi, functionName: "name" } as const,
          { address: h, abi: haulAbi, functionName: "symbol" } as const,
          { address: h, abi: haulAbi, functionName: "mintingPaused" } as const,
          { address: h, abi: haulAbi, functionName: "tokens" } as const,
          { address: h, abi: haulAbi, functionName: "unitsPerHaul" } as const,
        ])
      : [],
    query: { enabled: !!address && hauls.length > 0 },
  });

  const listed = MOCK_LIST.filter((m) => (network === "mainnet" ? true : "sepolia" in m));
  const knownReads = useReadContracts({
    contracts: address
      ? [
          ...listed.map(
            (m) =>
              ({
                address: tokenAddress(m, network),
                abi: mockStockAbi,
                functionName: "balanceOf",
                args: [address],
              }) as const,
          ),
          {
            address: usdc,
            abi: mockStockAbi,
            functionName: "balanceOf",
            args: [address],
          } as const,
        ]
      : [],
    query: { enabled: !!address },
  });

  const rows = hauls
    .map((h, i) => {
      const base = i * 6;
      const r = haulReads.data;
      const tokens = (r?.[base + 4]?.result as `0x${string}`[] | undefined) ?? [];
      const units = (r?.[base + 5]?.result as bigint[] | undefined) ?? [];
      const { nav, weights } = computeWeights(tokens, units, px);
      const balance = (r?.[base]?.result as bigint) ?? 0n;
      const symbols = tokens.map((t) => mockOf(t)?.symbol ?? t.slice(0, 6));
      return {
        address: h,
        balance,
        name: (r?.[base + 1]?.result as string) || "Haul",
        symbol: (r?.[base + 2]?.result as string) || "",
        paused: Boolean(r?.[base + 3]?.result),
        tokens,
        symbols,
        weights,
        usd: (Number(balance) / 1e18) * nav,
      };
    })
    .filter((r) => r.balance > 0n);

  const holdings = [
    ...listed.map((m, i) => {
      const balance = (knownReads.data?.[i]?.result as bigint) ?? 0n;
      const qty = Number(formatUnits(balance, m.decimals));
      const address = tokenAddress(m, network);
      return {
        key: address,
        address,
        symbol: m.symbol,
        name: m.name,
        balance,
        qty,
        usd: qty * (px(m.symbol) || 0),
        kind: "stock" as const,
      };
    }),
    (() => {
      const balance = (knownReads.data?.[listed.length]?.result as bigint) ?? 0n;
      const qty = Number(formatUnits(balance, USDC_DECIMALS));
      return {
        key: usdc,
        address: usdc,
        symbol: "USDC",
        name: "USD Coin",
        balance,
        qty,
        usd: qty,
        kind: "usdc" as const,
      };
    })(),
  ].filter((t) => t.balance > 0n);

  return (
    <div className="space-y-8">
      <div>
        <p className="label">Portfolio</p>
        <h1 className="display mt-2 text-5xl">Your positions</h1>
        <p className="mt-3 max-w-xl text-[var(--muted-foreground)]">
          Balances live in your wallet. Redeem any time, free of fees, back into the underlying stocks.
        </p>
      </div>

      {!address && <ConnectButton />}

      {address && (
        <div className="seg" role="tablist" aria-label="Portfolio">
          <button type="button" className="seg-item" role="tab" aria-selected={tab === "hauls"} onClick={() => setTab("hauls")}>
            Hauls
            {rows.length > 0 ? <span className="num ml-1.5 text-[11px] opacity-70">{rows.length}</span> : null}
          </button>
          <button type="button" className="seg-item" role="tab" aria-selected={tab === "tokens"} onClick={() => setTab("tokens")}>
            Tokens
            {holdings.length > 0 ? <span className="num ml-1.5 text-[11px] opacity-70">{holdings.length}</span> : null}
          </button>
        </div>
      )}

      {address && tab === "hauls" && (
        rows.length === 0 ? (
          <p className="card card-pad text-[var(--muted-foreground)]">
            You don’t hold any hauls yet. <Link to="/explore" className="text-[var(--accent-fg)] hover:underline">Explore</Link> or{" "}
            <Link to="/create" className="text-[var(--accent-fg)] hover:underline">create one</Link>.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {rows.map((r) => (
              <HeldHaulCard key={r.address} haul={r} />
            ))}
          </div>
        )
      )}

      {address && tab === "tokens" && (
        <div className="space-y-4">
          <FaucetButton />
          {holdings.length === 0 ? (
            <p className="card card-pad text-[var(--muted-foreground)]">
              No known tokens yet. Use the faucet for mock stocks, or buy a haul with USDC.
            </p>
          ) : (
            <ul className="card divide-y divide-[var(--border)] overflow-hidden">
              {holdings.map((t) => (
                <li key={t.key} className="flex items-center gap-3 px-4 py-3">
                  <TokenLogo symbol={t.symbol} address={t.address} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{t.symbol}</div>
                    <div className="fine truncate">{t.name}</div>
                  </div>
                  <div className="text-right">
                    <div className="num font-medium">
                      {t.qty.toLocaleString("en-US", { maximumFractionDigits: t.kind === "usdc" ? 2 : 4 })}
                    </div>
                    <div className="fine">{t.usd ? usd(t.usd) : "—"}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
