import { Link } from "react-router-dom";
import { formatUnits } from "viem";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { haulAbi, haulFactoryAbi } from "../abi";
import { BuyPanel } from "../components/BuyPanel";
import { ConnectButton } from "../components/ConnectButton";
import { FaucetButton } from "../components/FaucetButton";
import { FACTORY_ADDRESS, MOCKS, MOCK_SYMBOLS, type MockSymbol } from "../contracts";

const MOCK_BY_ADDR = Object.fromEntries(MOCK_SYMBOLS.map((s) => [MOCKS[s].toLowerCase(), s])) as Record<string, MockSymbol>;

export function Portfolio() {
  const { address } = useAccount();
  const list = useReadContract({ address: FACTORY_ADDRESS, abi: haulFactoryAbi, functionName: "hauls" });
  const hauls = (list.data as `0x${string}`[] | undefined) ?? [];
  const reads = useReadContracts({
    contracts: address
      ? hauls.flatMap((h) => [
          { address: h, abi: haulAbi, functionName: "balanceOf", args: [address] } as const,
          { address: h, abi: haulAbi, functionName: "name" } as const,
          { address: h, abi: haulAbi, functionName: "symbol" } as const,
          { address: h, abi: haulAbi, functionName: "creatorFeeBps" } as const,
          { address: h, abi: haulAbi, functionName: "minMint" } as const,
          { address: h, abi: haulAbi, functionName: "tokens" } as const,
          { address: h, abi: haulAbi, functionName: "mintingPaused" } as const,
        ])
      : [],
    query: { enabled: !!address && hauls.length > 0 },
  });

  const rows = hauls
    .map((h, i) => {
      const base = i * 7;
      const r = reads.data;
      return {
        address: h,
        balance: (r?.[base]?.result as bigint) ?? 0n,
        name: (r?.[base + 1]?.result as string) || "Haul",
        symbol: (r?.[base + 2]?.result as string) || "",
        fee: Number(r?.[base + 3]?.result ?? 0),
        minMint: (r?.[base + 4]?.result as bigint) ?? 0n,
        tokens: (r?.[base + 5]?.result as `0x${string}`[] | undefined) ?? [],
        paused: Boolean(r?.[base + 6]?.result),
      };
    })
    .filter((r) => r.balance > 0n);

  return (
    <div className="space-y-8">
      <div>
        <p className="label">Portfolio</p>
        <h1 className="display mt-2 text-5xl">Your hauls</h1>
        <p className="mt-3 max-w-xl text-[var(--muted-foreground)]">Balances live in your wallet. Redeem any time, free of fees, back into the underlying stocks.</p>
      </div>
      {!address && <ConnectButton />}
      {address && <FaucetButton />}
      {address && rows.length === 0 && <p className="card card-pad text-[var(--muted-foreground)]">You don’t hold any hauls yet. Explore or create one.</p>}
      <div className="space-y-6">
        {rows.map((r) => (
          <div key={r.address} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="card card-pad space-y-2">
              <Link to={`/h/${r.address}`} className="text-xl font-semibold tracking-tight hover:text-[var(--accent-fg)]">
                {r.name}
              </Link>
              <p className="text-sm text-[var(--muted-foreground)]">
                You hold <span className="num text-[var(--foreground)]">{Number(formatUnits(r.balance, 18)).toFixed(2)}</span> {r.symbol}
              </p>
            </div>
            <BuyPanel
              haul={r.address}
              name={r.symbol || r.name}
              creatorFeeBps={r.fee}
              minMint={r.minMint}
              tokens={r.tokens}
              symbols={r.tokens.map((t) => MOCK_BY_ADDR[t.toLowerCase()] ?? t.slice(0, 6))}
              paused={r.paused}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
