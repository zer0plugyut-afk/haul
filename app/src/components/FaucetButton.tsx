import { useMemo, useState } from "react";
import { formatUnits } from "viem";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { Faucet } from "kubai-icons-react";
import { faucetAbi } from "../abi";
import { MOCK_LIST, mockOf } from "../contracts";
import { useAddresses } from "../lib/net";
import { friendlyError } from "../lib/errors";
import { ConnectButton } from "./ConnectButton";
import { TokenLogo } from "./StockLogo";
import { TxAlert } from "./TxAlert";

const DEFAULT_DRIP = 10n * 10n ** 8n;
const DEFAULT_COOLDOWN = 24 * 60 * 60;

export function FaucetButton({ className = "" }: { className?: string }) {
  const { faucet, network } = useAddresses();
  if (network === "mainnet" || !faucet) return null;
  const { address } = useAccount();
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const wait = useWaitForTransactionReceipt({ hash });
  const [err, setErr] = useState("");

  const amountQ = useReadContract({ address: faucet, abi: faucetAbi, functionName: "dripAmount" });
  const coolQ = useReadContract({ address: faucet, abi: faucetAbi, functionName: "cooldown" });
  const listQ = useReadContract({ address: faucet, abi: faucetAbi, functionName: "tokenList" });
  const lastQ = useReadContract({
    address: faucet,
    abi: faucetAbi,
    functionName: "lastDrip",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  const dripAmount = (amountQ.data as bigint | undefined) ?? DEFAULT_DRIP;
  const cooldown = Number((coolQ.data as bigint | undefined) ?? BigInt(DEFAULT_COOLDOWN));
  const tokens = ((listQ.data as `0x${string}`[] | undefined) ?? MOCK_LIST.map((m) => m.sepolia as `0x${string}`));
  const last = Number((lastQ.data as bigint | undefined) ?? 0n);
  const readyAt = last && cooldown ? last + cooldown : 0;
  const now = Math.floor(Date.now() / 1000);
  const locked = readyAt > now;
  const remain = Math.max(0, readyAt - now);
  const remainLabel = locked
    ? remain >= 3600
      ? `${Math.floor(remain / 3600)}h ${Math.floor((remain % 3600) / 60)}m`
      : `${Math.ceil(remain / 60)}m`
    : null;
  const each = Number(formatUnits(dripAmount, 8));

  const rows = useMemo(
    () =>
      tokens.map((addr) => {
        const m = mockOf(addr);
        return { address: addr, symbol: m?.symbol ?? addr.slice(0, 6), name: m?.name ?? "Mock stock" };
      }),
    [tokens],
  );

  return (
    <div className={`card card-pad space-y-3 ${className}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-fg)]">
          <Faucet size={22} variant="color" color="#0052FF" trigger="none" />
        </span>
        <div className="min-w-0">
          <div className="font-semibold">Get test stocks</div>
          <p className="fine mt-0.5">
            Each claim sends {each.toLocaleString("en-US")} of every mock B20 below. Cooldown is{" "}
            {Math.round(cooldown / 3600)} hours
            {remainLabel ? ` · next claim in ${remainLabel}` : ""}.
          </p>
        </div>
      </div>
      <ul className="flex flex-wrap gap-2">
        {rows.map((r) => (
          <li
            key={r.address}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--muted)] px-2 py-1 text-xs"
            title={r.name}
          >
            <TokenLogo symbol={r.symbol} address={r.address} size={16} />
            <span className="num font-medium">
              {each} {r.symbol}
            </span>
          </li>
        ))}
      </ul>
      {!address ? (
        <ConnectButton />
      ) : (
        <button
          type="button"
          className="btn btn-ghost"
          disabled={isPending || wait.isLoading || locked}
          onClick={async () => {
            setErr("");
            try {
              await writeContractAsync({ address: faucet, abi: faucetAbi, functionName: "drip" });
            } catch (e) {
              setErr(friendlyError(e));
            }
          }}
        >
          <Faucet size={16} variant="color" color="#0052FF" trigger="parent" />
          {isPending || wait.isLoading ? "Dripping…" : wait.isSuccess ? "Test tokens received" : locked ? `Available in ${remainLabel}` : "Get test stocks"}
        </button>
      )}
      <TxAlert message={err} onDismiss={() => setErr("")} />
    </div>
  );
}
