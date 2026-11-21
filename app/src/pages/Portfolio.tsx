import { Link } from "react-router-dom";
import { useMemo } from "react";
import { formatUnits } from "viem";
import { useQuery } from "@tanstack/react-query";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { haulAbi, haulFactoryAbi, mockStockAbi } from "../abi";
import { BuyPanel } from "../components/BuyPanel";
import { ConnectButton } from "../components/ConnectButton";
import { FaucetButton } from "../components/FaucetButton";
import { TokenLogo } from "../components/StockLogo";
import { FACTORY_ADDRESS, MOCK_LIST, USDC_DECIMALS, USDC_SEPOLIA, mockOf } from "../contracts";
import { fetchStocks } from "../lib/api";
import { usd } from "../lib/format";
import { computeWeights, priceMap } from "../lib/hauls";

export function Portfolio() {
  const { address } = useAccount();
  const stocks = useQuery({ queryKey: ["stocks"], queryFn: fetchStocks, staleTime: 60_000 });
  const px = useMemo(() => priceMap(stocks.data), [stocks.data]);

  const list = useReadContract({ address: FACTORY_ADDRESS, abi: haulFactoryAbi, functionName: "hauls" });
  const hauls = (list.data as `0x${string}`[] | undefined) ?? [];
  const haulReads = useReadContracts({
    contracts: address
      ? hauls.flatMap((h) => [
          { address: h, abi: haulAbi, functionName: "balanceOf", args: [address] } as const,
          { address: h, abi: haulAbi, functionName: "name" } as const,
          { address: h, abi: haulAbi, functionName: "symbol" } as const,
          { address: h, abi: haulAbi, functionName: "creatorFeeBps" } as const,
          { address: h, abi: haulAbi, functionName: "minMint" } as const,
          { address: h, abi: haulAbi, functionName: "tokens" } as const,
          { address: h, abi: haulAbi, functionName: "mintingPaused" } as const,
          { address: h, abi: haulAbi, functionName: "unitsPerHaul" } as const,
        ])
      : [],
    query: { enabled: !!address && hauls.length > 0 },
  });

  const knownReads = useReadContracts({
    contracts: address
      ? [
          ...MOCK_LIST.map(
            (m) =>
              ({
                address: m.sepolia as `0x${string}`,
                abi: mockStockAbi,
                functionName: "balanceOf",
                args: [address],
              }) as const,
          ),
          {
            address: USDC_SEPOLIA,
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
      const base = i * 8;
      const r = haulReads.data;
      const tokens = (r?.[base + 5]?.result as `0x${string}`[] | undefined) ?? [];
      const units = (r?.[base + 7]?.result as bigint[] | undefined) ?? [];
      const { nav } = computeWeights(tokens, units, px);
      const balance = (r?.[base]?.result as bigint) ?? 0n;
      return {
        address: h,
        balance,
        name: (r?.[base + 1]?.result as string) || "Haul",
        symbol: (r?.[base + 2]?.result as string) || "",
        fee: Number(r?.[base + 3]?.result ?? 0),
        minMint: (r?.[base + 4]?.result as bigint) ?? 0n,
        tokens,
        paused: Boolean(r?.[base + 6]?.result),
        nav,
        usd: (Number(balance) / 1e18) * nav,
      };
    })
    .filter((r) => r.balance > 0n);

  const holdings = [
    ...MOCK_LIST.map((m, i) => {
      const balance = (knownReads.data?.[i]?.result as bigint) ?? 0n;
      const qty = Number(formatUnits(balance, m.decimals));
      return {
        key: m.sepolia,
        address: m.sepolia as `0x${string}`,
        symbol: m.symbol,
        name: m.name,
        balance,
        qty,
        usd: qty * (px(m.symbol) || 0),
        kind: "stock" as const,
      };
    }),
    (() => {
      const balance = (knownReads.data?.[MOCK_LIST.length]?.result as bigint) ?? 0n;
      const qty = Number(formatUnits(balance, USDC_DECIMALS));
      return {
        key: USDC_SEPOLIA,
        address: USDC_SEPOLIA,
        symbol: "USDC",
        name: "USD Coin",
        balance,
        qty,
        usd: qty,
        kind: "usdc" as const,
      };
    })(),
    ...rows.map((r) => ({
      key: r.address,
      address: r.address,
      symbol: r.symbol || "HAUL",
      name: r.name,
      balance: r.balance,
      qty: Number(formatUnits(r.balance, 18)),
      usd: r.usd,
      kind: "haul" as const,
    })),
  ].filter((t) => t.balance > 0n);

  return (
    <div className="space-y-8">
      <div>
        <p className="label">Portfolio</p>
        <h1 className="display mt-2 text-5xl">Your hauls</h1>
        <p className="mt-3 max-w-xl text-[var(--muted-foreground)]">
          Balances live in your wallet. Redeem any time, free of fees, back into the underlying stocks.
        </p>
      </div>
      {!address && <ConnectButton />}
      {address && <FaucetButton />}

      {address && (
        <section className="space-y-3">
          <h2 className="label">Tokens in this wallet</h2>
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
                    {t.kind === "haul" ? (
                      <Link to={`/h/${t.address}`} className="font-medium hover:text-[var(--accent-fg)]">
                        {t.symbol}
                      </Link>
                    ) : (
                      <div className="font-medium">{t.symbol}</div>
                    )}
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
        </section>
      )}

      {address && rows.length === 0 && (
        <p className="card card-pad text-[var(--muted-foreground)]">You don’t hold any hauls yet. Explore or create one.</p>
      )}
      <div className="space-y-6">
        {rows.map((r) => (
          <div key={r.address} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="card card-pad space-y-2">
              <div className="flex items-center gap-3">
                <TokenLogo symbol={r.symbol} address={r.address} size={36} />
                <Link to={`/h/${r.address}`} className="text-xl font-semibold tracking-tight hover:text-[var(--accent-fg)]">
                  {r.name}
                </Link>
              </div>
              <p className="text-sm text-[var(--muted-foreground)]">
                You hold <span className="num text-[var(--foreground)]">{Number(formatUnits(r.balance, 18)).toFixed(2)}</span>{" "}
                {r.symbol}
                {r.usd ? (
                  <>
                    {" "}
                    · <span className="num text-[var(--foreground)]">{usd(r.usd)}</span>
                  </>
                ) : null}
              </p>
            </div>
            <BuyPanel
              haul={r.address}
              name={r.symbol || r.name}
              creatorFeeBps={r.fee}
              minMint={r.minMint}
              tokens={r.tokens}
              symbols={r.tokens.map((t) => mockOf(t)?.symbol ?? t.slice(0, 6))}
              paused={r.paused}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
