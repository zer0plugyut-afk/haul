import { useState } from "react";
import { Link } from "react-router-dom";
import { formatUnits, parseUnits } from "viem";
import { useAccount, useBlock, useReadContract, useReadContracts, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import morphoMark from "../assets/morpho.svg";
import { mockStockAbi } from "../abi";
import { ConnectButton } from "../components/ConnectButton";
import { TxAlert } from "../components/TxAlert";
import { EXPLORER, EVEN_ADDRESS, MORPHO_ADDRESS, MORPHO_IRM, MORPHO_LLTV, MORPHO_MARKET_ID, MORPHO_ORACLE, USDC_SEPOLIA } from "../contracts";
import { useHaulNetwork } from "../components/NetworkSwitch";
import { friendlyError } from "../lib/errors";
import { usd } from "../lib/format";
import { accrueBorrowAssets, haulOracleAbi, irmAbi, MARKET_PARAMS, maxBorrowAssets, morphoAbi, toAssetsUp } from "../morpho";

const STEPS = [
  { n: "01", title: "Deposit a haul", text: "You supply EVEN, a fully-backed ERC-20 basket, as isolated collateral. Nothing else in Morpho is mixed with it." },
  { n: "02", title: "Borrow USDC", text: "Against that haul you can borrow official Circle USDC, up to the market’s liquidation loan-to-value." },
  { n: "03", title: "Watch health / LTV", text: "Your LTV is borrowed USDC divided by the haul’s oracle NAV. Health is how far you sit below the 77% LLTV." },
  { n: "04", title: "Liquidation if value drops", text: "If the haul’s NAV falls and your LTV crosses the LLTV, a liquidator can seize collateral to repay the loan." },
];

export function Collateral() {
  const [net] = useHaulNetwork();
  if (net === "mainnet") {
    return (
      <div className="px-6 py-16 text-center">
        <p className="label">Morpho collateral</p>
        <h1 className="display mt-2 text-[clamp(32px,6vw,48px)]">On testnet</h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-[var(--muted-foreground)]">The EVEN/USDC Morpho market is the Base Sepolia demo. Switch to Testnet to deposit EVEN and borrow USDC.</p>
      </div>
    );
  }
  const { address } = useAccount();
  const market = useReadContract({
    address: MORPHO_ADDRESS,
    abi: morphoAbi,
    functionName: "market",
    args: [MORPHO_MARKET_ID],
    query: { refetchInterval: 15_000 },
  });
  const pos = useReadContract({
    address: MORPHO_ADDRESS,
    abi: morphoAbi,
    functionName: "position",
    args: address ? [MORPHO_MARKET_ID, address] : undefined,
    query: { enabled: !!address, refetchInterval: 15_000 },
  });
  const oracle = useReadContracts({
    contracts: [
      { address: MORPHO_ORACLE, abi: haulOracleAbi, functionName: "navPerToken" },
      { address: MORPHO_ORACLE, abi: haulOracleAbi, functionName: "price" },
    ],
    query: { refetchInterval: 15_000 },
  });
  const bals = useReadContracts({
    contracts: address
      ? [
          { address: EVEN_ADDRESS, abi: mockStockAbi, functionName: "balanceOf", args: [address] },
          { address: USDC_SEPOLIA, abi: mockStockAbi, functionName: "balanceOf", args: [address] },
        ]
      : [],
    query: { enabled: !!address },
  });
  const block = useBlock({ query: { refetchInterval: 15_000 } });
  const irmRate = useReadContract({
    address: MORPHO_IRM,
    abi: irmAbi,
    functionName: "borrowRateView",
    args: market.data ? [MARKET_PARAMS, market.data] : undefined,
    query: { enabled: !!market.data, refetchInterval: 15_000 },
  });

  const m = market.data;
  const supplied = m ? Number(m.totalSupplyAssets) / 1e6 : 0;
  const borrowed = m ? Number(m.totalBorrowAssets) / 1e6 : 0;
  const nav = oracle.data?.[0]?.result ? Number(oracle.data[0].result) / 1e6 : 0;
  const price = (oracle.data?.[1]?.result as bigint | undefined) ?? 0n;
  const collateral = pos.data ? BigInt(pos.data[2]) : 0n;
  const borrowShares = pos.data ? BigInt(pos.data[1]) : 0n;
  const elapsed = m && block.data && block.data.timestamp > m.lastUpdate ? block.data.timestamp - m.lastUpdate : 0n;
  const rate = irmRate.data ?? 0n;
  const accruedBorrow = m ? accrueBorrowAssets(m.totalBorrowAssets, rate, elapsed) : 0n;
  const myBorrow = m ? toAssetsUp(borrowShares, accruedBorrow, m.totalBorrowShares) : 0n;
  const collatUsd = price > 0n ? Number((collateral * price) / 10n ** 36n) / 1e6 : 0;
  const myBorrowUsd = Number(myBorrow) / 1e6;
  const ltv = collatUsd > 0 ? myBorrowUsd / collatUsd : 0;
  const lltv = Number(MORPHO_LLTV) / 1e18;
  const health = myBorrowUsd > 0 ? lltv / ltv : null;
  const maxBorrow = m && price > 0n
    ? maxBorrowAssets(collateral, price, MORPHO_LLTV, borrowShares, m.totalBorrowAssets, m.totalBorrowShares, rate, elapsed)
    : 0n;
  const evenBal = (bals.data?.[0]?.result as bigint | undefined) ?? 0n;
  const usdcBal = (bals.data?.[1]?.result as bigint | undefined) ?? 0n;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="label inline-flex items-center gap-2">
            <img src={morphoMark} alt="" width={18} height={18} />
            Morpho Blue · Base Sepolia
          </p>
          <h1 className="display mt-2 text-[clamp(36px,6vw,64px)]">Collateral</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted-foreground)]">
            A haul is a plain ERC-20, so it can be listed as collateral on Morpho. On Sepolia we opened an isolated Morpho
            Blue market: the loan token is official Circle USDC, the collateral token is{" "}
            <Link className="text-[var(--accent-fg)] hover:underline" to={`/h/${EVEN_ADDRESS}`}>
              EVEN
            </Link>
            , an oracle prices the haul from its MockDex NAV, the AdaptiveCurve interest-rate model is on, and the
            liquidation LTV is 77%. This is a testnet prototype, not a mainnet listing.
          </p>
        </div>
        <img src={morphoMark} alt="Morpho" width={48} height={50} className="shrink-0" />
      </div>

      <div className="grid border-y border-[var(--line)] sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <div
            key={s.n}
            className={`feature-cell flex min-h-52 flex-col gap-6 p-6 ${i < 3 ? "lg:border-r lg:border-[var(--line)]" : ""} ${i % 2 === 0 ? "sm:border-r sm:border-[var(--line)]" : ""}`}
          >
            <div className="num text-[11px] text-[var(--muted-foreground)]">{s.n}</div>
            <div className="mt-auto">
              <h2 className="text-xl font-medium tracking-tight">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">{s.text}</p>
            </div>
          </div>
        ))}
      </div>

      <dl className="stat-grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        <Stat k="EVEN NAV">{nav ? usd(nav) : "—"}</Stat>
        <Stat k="Supplied">{market.isLoading ? "—" : usd(supplied)}</Stat>
        <Stat k="Borrowed">{market.isLoading ? "—" : usd(borrowed)}</Stat>
        <Stat k="Your LTV">{address ? `${(ltv * 100).toFixed(1)}%` : "—"}</Stat>
        <Stat k="Health">{health == null ? "—" : health.toFixed(2)}</Stat>
        <Stat k="LLTV">77%</Stat>
      </dl>

      <p className="fine">
        Your collateral {collateral ? `${Number(formatUnits(collateral, 18)).toFixed(2)} EVEN` : "—"} · borrowed{" "}
        {address ? `${fmtUsdc(myBorrow)} USDC` : "—"} · value {collatUsd ? usd(collatUsd) : "—"}. Market{" "}
        <a className="text-[var(--accent-fg)] hover:underline" href={`${EXPLORER}/address/${MORPHO_ADDRESS}`} target="_blank" rel="noreferrer">
          Morpho Blue
        </a>
        {" · "}
        <a className="text-[var(--accent-fg)] hover:underline" href={`${EXPLORER}/address/${MORPHO_ORACLE}`} target="_blank" rel="noreferrer">
          NAV oracle
        </a>
        .
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <ActionCard
          title="Deposit EVEN"
          hint={`Wallet ${Number(formatUnits(evenBal, 18)).toFixed(2)} EVEN`}
          token={EVEN_ADDRESS}
          decimals={18}
          label="EVEN"
          disabled={!address}
          onGo={async (write, amt) => {
            await write({ address: EVEN_ADDRESS, abi: mockStockAbi, functionName: "approve", args: [MORPHO_ADDRESS, amt] });
            await write({
              address: MORPHO_ADDRESS,
              abi: morphoAbi,
              functionName: "supplyCollateral",
              args: [MARKET_PARAMS, amt, address!, "0x"],
            });
          }}
        />
        <ActionCard
          title="Borrow USDC"
          hint={`Wallet ${Number(formatUnits(usdcBal, 6)).toFixed(2)} USDC`}
          token={USDC_SEPOLIA}
          decimals={6}
          label="USDC"
          disabled={!address}
          max={address ? maxBorrow : undefined}
          meta={address ? `LTV ${(ltv * 100).toFixed(1)}% · Health ${health == null ? "—" : health.toFixed(2)}` : undefined}
          onGo={async (write, amt) => {
            await write({
              address: MORPHO_ADDRESS,
              abi: morphoAbi,
              functionName: "borrow",
              args: [MARKET_PARAMS, amt, 0n, address!, address!],
            });
          }}
        />
      </div>
      {!address && <ConnectButton />}
    </div>
  );
}

function fmtUsdc(wei: bigint): string {
  const s = formatUnits(wei, 6);
  if (!s.includes(".")) return `${s}.00`;
  const [i, f] = s.split(".");
  return f.length >= 2 ? s : `${i}.${f.padEnd(2, "0")}`;
}

function Stat({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="label">{k}</dt>
      <dd className="num mt-1.5 truncate text-sm">{children}</dd>
    </div>
  );
}

function ActionCard({
  title,
  hint,
  decimals,
  label,
  disabled,
  max,
  meta,
  onGo,
}: {
  title: string;
  hint: string;
  token: `0x${string}`;
  decimals: number;
  label: string;
  disabled: boolean;
  max?: bigint;
  meta?: string;
  onGo: (write: ReturnType<typeof useWriteContract>["writeContractAsync"], amt: bigint) => Promise<void>;
}) {
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash });
  const [val, setVal] = useState("");
  const [err, setErr] = useState("");
  let amt = 0n;
  let parseBad = false;
  if (val.trim()) {
    try {
      amt = parseUnits(val.trim(), decimals);
    } catch {
      parseBad = true;
    }
  }
  const overMax = max != null && !parseBad && amt > max;
  const maxLabel = max != null ? `Max you can borrow is ${fmtUsdc(max)} USDC` : "";
  const run = async () => {
    setErr("");
    try {
      if (parseBad) throw new Error("Enter a valid amount.");
      if (amt <= 0n) throw new Error("Enter an amount.");
      if (max != null && amt > max) throw new Error(maxLabel);
      await onGo(writeContractAsync, amt);
    } catch (e) {
      setErr(friendlyError(e));
    }
  };
  return (
    <section className="card card-pad space-y-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <p className="fine mt-1">{hint}</p>
      </div>
      <label className="block">
        <span className="label flex items-center justify-between gap-3">
          {label}
          {max != null && (
            <button
              type="button"
              className="text-[11px] font-medium tracking-wide text-[var(--accent-fg)] hover:underline disabled:opacity-50"
              disabled={disabled || max <= 0n}
              onClick={() => {
                setVal(formatUnits(max, decimals));
                setErr("");
              }}
            >
              MAX
            </button>
          )}
        </span>
        <input
          className="mt-1.5 h-11 w-full rounded-full border border-[var(--line)] px-4 text-sm"
          inputMode="decimal"
          value={val}
          onChange={(e) => {
            setVal(e.target.value);
            setErr("");
          }}
          disabled={disabled}
        />
      </label>
      {max != null && (
        <p className={`fine ${overMax ? "text-loss" : ""}`}>{maxLabel}</p>
      )}
      {meta && <p className="fine">{meta}</p>}
      {err && <TxAlert message={err} onDismiss={() => setErr("")} />}
      <div className="flex flex-col items-start gap-3">
        <button
          type="button"
          className="pill-cta inline-flex h-11 items-center justify-center rounded-full px-5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
          disabled={disabled || isPending || receipt.isLoading || overMax || parseBad || (max != null && max <= 0n)}
          onClick={() => void run()}
        >
          {isPending || receipt.isLoading ? "Confirm in wallet…" : title}
        </button>
        {hash && (
          <a className="fine text-[var(--accent-fg)] hover:underline" href={`${EXPLORER}/tx/${hash}`} target="_blank" rel="noreferrer">
            View transaction
          </a>
        )}
      </div>
    </section>
  );
}
