import { useMemo, useState } from "react";
import { formatUnits, parseUnits } from "viem";
import { useAccount, usePublicClient, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { haulAbi, haulZapperAbi, mockStockAbi } from "../abi";
import {
  DEFAULT_MIN_BUY_USD,
  PLATFORM_FEE_BPS,
  USDC_DECIMALS,
  USDC_MAINNET,
  zapDeadline,
} from "../contracts";
import { isEligible } from "../lib/eligibility";
import { requestMintApproval } from "../lib/approval";
import { useAddresses } from "../lib/net";
import { friendlyError } from "../lib/errors";
import { feePct, usd } from "../lib/format";
import { ConnectButton } from "./ConnectButton";
import { TxAlert } from "./TxAlert";
import { Faucet } from "kubai-icons-react";
import { TokenLogo, UsdcLogo } from "./StockLogo";

export function BuyPanel({
  haul,
  name,
  creatorFeeBps,
  minMint,
  tokens,
  symbols,
  paused,
}: {
  haul: `0x${string}`;
  name: string;
  creatorFeeBps: number;
  minMint: bigint;
  tokens: `0x${string}`[];
  symbols: string[];
  paused: boolean;
}) {
  const { zapper, usdc, explorer, chainId, network } = useAddresses();
  const mainnet = network === "mainnet";
  const { address } = useAccount();
  const client = usePublicClient({ chainId });
  const [usdIn, setUsdIn] = useState(String(DEFAULT_MIN_BUY_USD));
  const [mode, setMode] = useState<"buy" | "sell">("buy");
  const [pay, setPay] = useState<"usdc" | "stocks">("usdc");
  const [step, setStep] = useState("");
  const [err, setErr] = useState("");
  const gross = useMemo(() => {
    const n = Number(usdIn);
    if (!Number.isFinite(n) || n <= 0) return 0n;
    try {
      return parseUnits(n.toFixed(2), 18);
    } catch {
      return 0n;
    }
  }, [usdIn]);

  const previewQ = useReadContract({
    address: haul,
    abi: haulAbi,
    functionName: "previewMint",
    args: [gross || 1n],
  });
  const quoteQ = useReadContract({
    address: zapper,
    abi: haulZapperAbi,
    functionName: "quoteMint",
    args: [haul, gross || 1n],
    query: { enabled: pay === "usdc" && gross > 0n },
  });
  const usdcBalQ = useReadContract({
    address: usdc,
    abi: mockStockAbi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address && pay === "usdc" },
  });
  const balQ = useReadContract({
    address: haul,
    abi: haulAbi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  const preview = previewQ.data as readonly [bigint, bigint, bigint, readonly bigint[]] | undefined;
  const needed = preview?.[3] ?? [];
  const userOut = preview?.[0] ?? 0n;
  const creatorFee = preview?.[1] ?? 0n;
  const platformFee = preview?.[2] ?? 0n;
  const usdcNeeded = (quoteQ.data as readonly [bigint, readonly bigint[]] | undefined)?.[0] ?? 0n;
  const haulBal = (balQ.data as bigint | undefined) ?? 0n;
  const usdcBal = (usdcBalQ.data as bigint | undefined) ?? 0n;
  const eligible = isEligible();
  const minUsd = Number(formatUnits(minMint || 0n, 18));

  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const wait = useWaitForTransactionReceipt({ hash });
  const busy = isPending || wait.isLoading;

  const buy = async () => {
    if (!address || !gross) return;
    setErr("");
    try {
      if (pay === "usdc") {
        const max = usdcNeeded + usdcNeeded / 50n; // 2% headroom
        if (!client) throw new Error("No client");
        setStep("Approve USDC");
        const allowance = (await client.readContract({
          address: usdc,
          abi: mockStockAbi,
          functionName: "allowance",
          args: [address, zapper],
        })) as bigint;
        if (allowance < max) {
          const approveHash = await writeContractAsync({
            address: usdc,
            abi: mockStockAbi,
            functionName: "approve",
            args: [zapper, max],
            chainId,
          });
          await client.waitForTransactionReceipt({ hash: approveHash });
        }
        setStep("Checking region");
        const approval = await requestMintApproval(address, haul, chainId);
        setStep("Buying with USDC");
        await writeContractAsync({
          address: zapper,
          abi: haulZapperAbi,
          functionName: "mintWithUsdc",
          args: [haul, gross, max, BigInt(approval.deadline), approval.signature],
          chainId,
        });
      } else {
        await requestMintApproval(address, haul, chainId);

        for (let i = 0; i < tokens.length; i++) {
          const token = tokens[i]!;
          const amount = needed[i] ?? 0n;
          setStep(`Approve ${symbols[i] ?? "token"}`);
          await writeContractAsync({ address: token, abi: mockStockAbi, functionName: "approve", args: [haul, amount] });
        }
        setStep("Minting haul");
        await writeContractAsync({ address: haul, abi: haulAbi, functionName: "mint", args: [gross] });
      }
      setStep("Done");
    } catch (e) {
      setStep("");
      setErr(friendlyError(e));
    }
  };

  const sell = async () => {
    if (!address || haulBal === 0n) return;
    setErr("");
    try {
      setStep("Redeeming");
      await writeContractAsync({ address: haul, abi: haulAbi, functionName: "redeem", args: [haulBal] });
      setStep("Done");
    } catch (e) {
      setStep("");
      setErr(friendlyError(e));
    }
  };

  return (
    <div className="card card-pad space-y-4">
      <div className="seg w-full">
        <button type="button" className="seg-item flex-1" aria-selected={mode === "buy"} onClick={() => setMode("buy")}>
          Buy
        </button>
        <button type="button" className="seg-item flex-1" aria-selected={mode === "sell"} onClick={() => setMode("sell")}>
          Sell
        </button>
      </div>

      {mode === "buy" ? (
        <>
          <div className="seg w-full">
            <button type="button" className="seg-item flex-1" aria-selected={pay === "usdc"} onClick={() => setPay("usdc")}>
              Pay with USDC
            </button>
            <button type="button" className="seg-item flex-1" aria-selected={pay === "stocks"} onClick={() => setPay("stocks")}>
              Pay with stocks
            </button>
          </div>

          {pay === "usdc" && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--muted)] px-3 py-2.5">
              <UsdcLogo size={20} className="mt-0.5" />
              <div className="min-w-0 text-xs leading-relaxed">
                <div className="font-semibold text-[var(--foreground)]">{mainnet ? "USDC on Base" : "Circle USDC on Base Sepolia"}</div>
                <a className="num break-all text-[var(--accent-fg)] hover:underline" href={`${explorer}/token/${usdc}`} target="_blank" rel="noreferrer">
                  {usdc}
                </a>
                <p className="mt-1 text-[var(--muted-foreground)]">
                  {mainnet
                    ? "Buys route through Aerodrome with native USDC."
                    : "Testnet only: a MockDex sells the mock stocks at the last Coinbase / Chainlink (or Yahoo) price."}
                </p>
                {address && (
                  <p className="mt-1 num">
                    Your balance {Number(formatUnits(usdcBal, USDC_DECIMALS)).toLocaleString()} USDC
                    {usdcNeeded > 0n ? ` · quote ${Number(formatUnits(usdcNeeded, USDC_DECIMALS)).toFixed(2)} USDC` : ""}
                  </p>
                )}
                {!mainnet && (
                  <>
                    <a
                      href="https://faucet.circle.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`mt-2 inline-flex items-center gap-1.5 font-semibold text-[var(--accent-fg)] hover:underline ${!address || usdcBal === 0n ? "rounded-full bg-white px-3 py-1.5 ring-1 ring-[var(--border)]" : ""}`}
                    >
                      <Faucet size={16} variant="color" color="#0052FF" trigger="parent" />
                      Get test USDC
                    </a>
                    {(!address || usdcBal === 0n) && (
                      <p className="mt-1 text-[var(--muted-foreground)]">Open Circle’s faucet and pick Base Sepolia.</p>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          <label className="block space-y-1.5">
            <span className="label">Amount (USD of haul tokens)</span>
            <input className="field num" inputMode="decimal" value={usdIn} onChange={(e) => setUsdIn(e.target.value)} />
          </label>
          <p className="fine">
            Min buy {usd(minUsd || DEFAULT_MIN_BUY_USD)} · creator fee {feePct(creatorFeeBps)} + {feePct(PLATFORM_FEE_BPS)} platform
            fee on buys · selling is free and in-kind.
          </p>
          {gross > 0n && (
            <ul className="fine space-y-1">
              {symbols.map((s, i) => (
                <li key={s} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <TokenLogo symbol={s} address={tokens[i]} size={16} />
                    {s}
                  </span>
                  <span className="num">{needed[i] != null ? formatUnits(needed[i]!, 8) : "—"}</span>
                </li>
              ))}
              <li className="flex justify-between pt-1">
                <span>You receive</span>
                <span className="num">
                  {formatUnits(userOut, 18)} {name}
                </span>
              </li>
              <li className="flex justify-between">
                <span>Fees (in haul tokens)</span>
                <span className="num">{formatUnits(creatorFee + platformFee, 18)}</span>
              </li>
            </ul>
          )}
          {paused && <p className="callout callout-warn">Minting is paused on this haul. Redeeming still works.</p>}
          {!eligible && <p className="callout callout-warn">Minting is only available to eligible non-US persons.</p>}
          <TxAlert message={err} onDismiss={() => setErr("")} />
          {!address ? (
            <ConnectButton />
          ) : (
            <button
              type="button"
              className="btn btn-primary w-full"
              disabled={!eligible || paused || busy || gross < minMint || (pay === "usdc" && usdcNeeded === 0n && gross > 0n && quoteQ.isLoading)}
              onClick={buy}
            >
              {busy ? "Confirm in wallet…" : pay === "usdc" ? `Buy ${name} with USDC` : `Buy ${name}`}
            </button>
          )}
        </>
      ) : (
        <>
          <p className="text-sm">
            You hold <span className="num font-medium">{formatUnits(haulBal, 18)}</span> {name}. Selling is free — you get your share of
            every underlying stock back. Redeem is always in-kind, not USDC.
          </p>
          <TxAlert message={err} onDismiss={() => setErr("")} />
          {!address ? (
            <ConnectButton />
          ) : (
            <button type="button" className="btn btn-primary w-full" disabled={haulBal === 0n || busy} onClick={sell}>
              {busy ? "Confirm in wallet…" : "Redeem all"}
            </button>
          )}
        </>
      )}
      {hash && (
        <a className="fine mt-3 inline-flex items-center text-[var(--accent-fg)] underline" href={`${explorer}/tx/${hash}`} target="_blank" rel="noreferrer">
          View transaction
        </a>
      )}
      {step && step !== "Done" && <p className="fine">{step}</p>}
      {step === "Done" && <p className="fine text-gain">Done.</p>}
    </div>
  );
}
