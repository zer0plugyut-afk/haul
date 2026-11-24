import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { parseUnits } from "viem";
import { useAccount, usePublicClient, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ArrowRight, BadgePercent, CircleCheck, CirclePlus, FileText } from "kubai-icons-react";
import { haulAbi, haulFactoryAbi, haulZapperAbi, mockStockAbi } from "../abi";
import { BacktestView } from "../components/BacktestView";
import { ConnectButton } from "../components/ConnectButton";
import { FaucetButton } from "../components/FaucetButton";
import { Field } from "../components/Field";
import { StockLogo } from "../components/StockLogo";
import { TxAlert } from "../components/TxAlert";
import {
  ASSET_GROUPS,
  DEFAULT_CREATOR_FEE_BPS,
  DEFAULT_MIN_BUY_USD,
  MOCK_LIST,
  PLATFORM_FEE_BPS,
  zapDeadline,
  type MockSymbol,
  type MockToken,
} from "../contracts";
import { fetchBacktest, fetchStocks, underlyingTicker, type Backtest, type Stock } from "../lib/api";
import { isEligible } from "../lib/eligibility";
import { friendlyError } from "../lib/errors";
import { requestMintApproval } from "../lib/approval";
import { useAddresses } from "../lib/net";
import { tokenAddress } from "../contracts";
import { feePct, usd } from "../lib/format";
import {
  HORIZON_LABEL,
  HORIZONS,
  LIMITS,
  horizonOnChain,
  saveMeta,
  type Horizon,
} from "../lib/meta";

const STEPS = ["Assets", "Thesis", "Fee", "Publish"] as const;

const DRAFT = {
  picks: [
    { symbol: "NVDAc" as const, weight: 30 },
    { symbol: "AMDc" as const, weight: 20 },
    { symbol: "AVGOc" as const, weight: 15 },
    { symbol: "PLTRc" as const, weight: 15 },
    { symbol: "CRWDc" as const, weight: 10 },
    { symbol: "MSFTc" as const, weight: 10 },
  ],
  name: "AI Picks & Shovels",
  symbol: "SHOVEL",
  tagline: "Chips, cloud and the software that trains the models.",
  thesis:
    "The durable way to sit on AI is the picks and shovels: compute, custom silicon, and the software that deploys it. Weights stay frozen after you publish.",
  why: {
    NVDAc: "The silicon every lab still has to buy.",
    AMDc: "Broad compute when the lead name is scarce.",
    AVGOc: "Custom silicon and networking for the same build-out.",
    PLTRc: "The software layer that ships the models.",
    CRWDc: "Identity and access around the same stack.",
    MSFTc: "Cloud and distribution sitting next to the chips.",
  } as Record<string, string>,
  risks:
    "A capex pause or export controls would hit the semiconductor sleeve first. This haul is concentrated in one theme.",
  horizon: "3y+" as const,
  feeBps: 50,
  minBuy: 5,
};


type PickItem = { symbol: MockSymbol; weight: number };

function evenSplit(ids: MockSymbol[]): PickItem[] {
  const n = ids.length;
  if (!n) return [];
  const base = Math.floor(100 / n);
  let rest = 100 - base * n;
  return ids.map((symbol) => ({ symbol, weight: base + (rest-- > 0 ? 1 : 0) }));
}

export function Create() {
  const { factory, zapper, usdc, chainId, network } = useAddresses();
  const nav = useNavigate();
  const { address } = useAccount();
  const client = usePublicClient();
  const stocks = useQuery({ queryKey: ["stocks"], queryFn: fetchStocks, staleTime: 60_000 });
  const bySym = useMemo(() => new Map((stocks.data ?? []).map((s) => [s.symbol, s])), [stocks.data]);

  const [step, setStep] = useState(0);
  const stepsRef = useRef<HTMLOListElement>(null);
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    stepsRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [step]);

  const [picks, setPicks] = useState<PickItem[]>([
    { symbol: "NVDAc", weight: 25 },
    { symbol: "AAPLc", weight: 25 },
    { symbol: "MSFTc", weight: 20 },
    { symbol: "GOOGLc", weight: 20 },
    { symbol: "TSLAc", weight: 10 },
  ]);
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [tagline, setTagline] = useState("");
  const [thesis, setThesis] = useState("");
  const [risks, setRisks] = useState("");
  const [why, setWhy] = useState<Record<string, string>>({});
  const [horizon, setHorizon] = useState<Horizon | null>(null);
  const [minBuy, setMinBuy] = useState(DEFAULT_MIN_BUY_USD);
  const [feeBps, setFeeBps] = useState(DEFAULT_CREATOR_FEE_BPS);
  const [pay, setPay] = useState<"usdc" | "stocks">("usdc");
  const [bt, setBt] = useState<Backtest | null>(null);
  const [loadingBt, setLoadingBt] = useState(false);
  const [err, setErr] = useState("");
  const [accept, setAccept] = useState(false);

  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const wait = useWaitForTransactionReceipt({ hash });

  const totalW = picks.reduce((s, p) => s + p.weight, 0);
  const canAssets = picks.length >= 2 && picks.length <= 6 && totalW === 100;
  const catalog = MOCK_LIST;

  const textErrors = useMemo(() => {
    const e: string[] = [];
    const req = (value: string, label: string, max: number) => {
      if (!value.trim()) e.push(`${label} is required.`);
      else if (value.trim().length > max) e.push(`${label}: ${max} characters max.`);
    };
    req(name, "Name", LIMITS.name);
    req(symbol, "Symbol", LIMITS.symbol);
    req(tagline, "Tagline", LIMITS.tagline);
    req(thesis, "Thesis", LIMITS.thesis);
    req(risks, "Risks", LIMITS.risks);
    if (!horizon) e.push("Pick a time horizon.");
    for (const p of picks) {
      const w = (why[p.symbol] ?? "").trim();
      if (!w) e.push(`Say why ${p.symbol} is in.`);
      else if (w.length > LIMITS.why) e.push(`Why ${p.symbol}: ${LIMITS.why} characters max.`);
    }
    return e;
  }, [name, symbol, tagline, thesis, risks, horizon, picks, why]);
  const canThesis = textErrors.length === 0;

  const toggle = (m: MockToken) => {
    setPicks((cur) => {
      if (cur.some((p) => p.symbol === m.symbol)) return evenSplit(cur.filter((p) => p.symbol !== m.symbol).map((p) => p.symbol));
      if (cur.length >= 6) return cur;
      return evenSplit([...cur.map((p) => p.symbol), m.symbol]);
    });
  };
  const setWeight = (sym: MockSymbol, weight: number) => {
    setPicks((cur) => cur.map((p) => (p.symbol === sym ? { ...p, weight } : p)));
  };

  const applyDraft = () => {
    setPicks(DRAFT.picks.map((p) => ({ ...p })));
    setName(DRAFT.name);
    setSymbol(DRAFT.symbol);
    setTagline(DRAFT.tagline);
    setThesis(DRAFT.thesis);
    setWhy({ ...DRAFT.why });
    setRisks(DRAFT.risks);
    setHorizon(DRAFT.horizon);
    setFeeBps(DRAFT.feeBps);
    setMinBuy(DRAFT.minBuy);
    setStep(0);
  };

  const runPreview = async () => {
    if (!canAssets) return;
    setLoadingBt(true);
    try {
      const data = await fetchBacktest(picks.map((p) => ({ ticker: underlyingTicker(p.symbol), weight: p.weight / totalW })));
      setBt(data);
    } catch (e) {
      setErr(friendlyError(e));
    } finally {
      setLoadingBt(false);
    }
  };

  useEffect(() => {
    if (canAssets) void runPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picks.map((p) => `${p.symbol}:${p.weight}`).join(",")]);

  const unitsFor = (list: PickItem[]) =>
    list.map((p) => {
      const nav = bySym.get(p.symbol)?.nav_price || 0;
      if (!nav) return 1n;
      return BigInt(Math.max(1, Math.round((p.weight / 100) * 1e8 / nav)));
    });

  const publish = async () => {
    if (!address || !canAssets || !canThesis || !horizon || !isEligible()) return;
    if (picks.some((p) => !bySym.get(p.symbol)?.nav_price)) {
      setErr("Prices haven't loaded for every name yet. Wait a moment and try again.");
      return;
    }
    setErr("");
    try {
      if (!client) throw new Error("No client");
      const tokens = picks.map((p) => tokenAddress(catalog.find((m) => m.symbol === p.symbol)!, network));
      const units = unitsFor(picks);
      const rawBps = picks.map((p) => Math.round((p.weight / totalW) * 10_000));
      const drift = rawBps.reduce((s, n) => s + n, 0) - 10_000;
      if (rawBps.length) rawBps[0] -= drift;
      const createHash = await writeContractAsync({
        address: factory,
        abi: haulFactoryAbi,
        functionName: "createHaul",
        args: [name, symbol.toUpperCase(), tagline, tokens, units, rawBps.map((n) => n), 500, feeBps, parseUnits(String(minBuy), 18), horizonOnChain(horizon)],
      });
      await client.waitForTransactionReceipt({ hash: createHash });
      const created = (await client.readContract({
        address: factory,
        abi: haulFactoryAbi,
        functionName: "creatorHauls",
        args: [address],
      })) as `0x${string}`[];
      const haul = created.at(-1);
      if (!haul) {
        nav("/explore");
        return;
      }
      try {
        await saveMeta({
          address: haul.toLowerCase(),
          name: name.trim(),
          symbol: symbol.trim().toUpperCase(),
          tagline: tagline.trim(),
          thesis: thesis.trim(),
          risks: risks.trim(),
          why: Object.fromEntries(picks.map((p) => [p.symbol, (why[p.symbol] ?? "").trim()])),
          horizon,
        });
      } catch (e) {
        console.error("[haul]", e);
      }
      const gross = parseUnits(String(Math.max(minBuy, DEFAULT_MIN_BUY_USD)), 18);
      try {
        if (pay === "usdc") {
          const quote = (await client.readContract({
            address: zapper,
            abi: haulZapperAbi,
            functionName: "quoteMint",
            args: [haul, gross],
          })) as readonly [bigint, readonly bigint[]];
          const max = quote[0] + quote[0] / 50n;
          const allowance = (await client.readContract({
            address: usdc,
            abi: mockStockAbi,
            functionName: "allowance",
            args: [address, zapper],
          })) as bigint;
          if (allowance < max) {
            const approveHash = await writeContractAsync({ address: usdc, abi: mockStockAbi, functionName: "approve", args: [zapper, max], chainId });
            await client.waitForTransactionReceipt({ hash: approveHash });
          }
          const approval = await requestMintApproval(address!, haul, chainId);
          await writeContractAsync({ address: zapper, abi: haulZapperAbi, functionName: "mintWithUsdc", args: [haul, gross, max, BigInt(approval.deadline), approval.signature], chainId });
        } else {
          for (const token of tokens) {
            await writeContractAsync({ address: token, abi: mockStockAbi, functionName: "approve", args: [haul, 2n ** 255n] });
          }
          await writeContractAsync({ address: haul, abi: haulAbi, functionName: "mint", args: [gross] });
        }
      } catch (e) {
        console.error("[haul]", e);
        nav(`/h/${haul}`);
        return;
      }
      nav(`/h/${haul}`);
    } catch (e) {
      setErr(friendlyError(e));
    }
  };

  const meta = (s: MockSymbol): Stock | MockToken | undefined => bySym.get(s) ?? catalog.find((m) => m.symbol === s);

  const preview = (
    <aside className="min-w-0 space-y-3 lg:sticky lg:top-24 lg:self-start">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="label m-0">Live preview</h2>
          {loadingBt && <span className="fine">Updating…</span>}
        </div>
        {bt && !bt.error && <BacktestView a={bt} compact />}
        {bt?.error && <p className="callout callout-warn">{bt.error}</p>}
        {!bt && <p className="fine">Pick at least two stocks to see how $1,000 would have done versus SPY and BTC.</p>}
      </div>
    </aside>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Create</p>
          <h1 className="display mt-2 text-5xl sm:text-6xl">Pack a haul</h1>
          <p className="mt-3 max-w-xl text-[var(--muted-foreground)]">
            Two to six official Coinbase B20s, frozen weights, fully backed. Icons, names and prices come from Base&apos;s tokenized
            stocks API. Testnet minting uses mocks of those exact tokens.
          </p>
        </div>
        <button type="button" className="btn btn-ghost shrink-0" onClick={applyDraft}>
          <FileText size={16} color="#0052FF" trigger="parent" /> Use draft
        </button>
      </div>

      {!address && (
        <p className="callout">Connect a wallet to publish. You can build and preview without one.</p>
      )}

      <ol ref={stepsRef} className="steps scroll-mt-24" aria-label="Create steps">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              className={`step ${i === step ? "is-on" : ""} ${i < step ? "is-done" : ""}`}
              onClick={() => i <= step && setStep(i)}
            >
              <span className="step-num">{i < step ? <CircleCheck size={16} variant="color" color="#0052FF" trigger="none" /> : i + 1}</span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            <p className="text-sm text-[var(--muted-foreground)]">
              Pick 2–6 names. Selected chips are highlighted. Weights must sum to 100%.
            </p>
            {ASSET_GROUPS.map((g) => (
              <div key={g.id} className="space-y-2">
                <div className="label">{g.label}</div>
                <div className="flex flex-wrap gap-2">
                  {catalog
                    .filter((m) => m.group === g.id)
                    .map((m) => {
                      const on = picks.some((p) => p.symbol === m.symbol);
                      const st = bySym.get(m.symbol);
                      return (
                        <button
                          key={m.symbol}
                          type="button"
                          className={`asset-chip ${on ? "is-on" : ""}`}
                          aria-pressed={on}
                          onClick={() => toggle(m)}
                        >
                          <StockLogo symbol={m.symbol} size={22} />
                          <span>
                            <span className="block text-sm font-semibold leading-tight">{m.symbol}</span>
                            <span className="block text-[11px] text-[var(--muted-foreground)]">
                              {st?.nav_price ? usd(st.nav_price) : "—"}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}

            {picks.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="label">Weights</div>
                  <button type="button" className="btn btn-ghost !py-1 !px-3 text-sm" onClick={() => setPicks(evenSplit(picks.map((p) => p.symbol)))}>
                    Split evenly
                  </button>
                </div>
                <div className="card divide-y divide-[var(--border)] overflow-hidden">
                  {picks.map((p) => {
                    const st = meta(p.symbol);
                    return (
                      <div key={p.symbol} className="flex items-center gap-3 px-3 py-2.5">
                        <StockLogo symbol={p.symbol} size={28} />
                        <div className="min-w-0 flex-1">
                          <div className="font-medium leading-tight whitespace-nowrap">{p.symbol}</div>
                          <div className="fine truncate">{st && "name" in st ? st.name : p.symbol}</div>
                        </div>
                        <input
                          className="field num !w-14 !min-w-14 !max-w-14 shrink-0 !px-1 !py-1.5 text-center"
                          inputMode="numeric"
                          value={p.weight}
                          onChange={(e) => setWeight(p.symbol, Number(e.target.value) || 0)}
                          aria-label={`${p.symbol} weight`}
                        />
                        <span className="shrink-0 text-sm text-[var(--muted-foreground)]">%</span>
                        <button type="button" className="btn-ghost btn shrink-0 !px-2 !py-1 text-sm" onClick={() => toggle(catalog.find((m) => m.symbol === p.symbol)!)}>
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className={`fine ${totalW === 100 ? "" : "text-loss"}`}>
                  {picks.length} of 2–6 assets · total {totalW}%
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn btn-primary" disabled={!canAssets} onClick={() => setStep(1)}>
                Next · Thesis <ArrowRight size={16} trigger="parent" />
              </button>
            </div>
          </div>
          {preview}
        </div>
      )}

      {step === 1 && (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            <Field label="Name" max={LIMITS.name} value={name} onChange={setName} placeholder="AI Picks & Shovels" />
            <Field label="Symbol" max={LIMITS.symbol} value={symbol} onChange={(v) => setSymbol(v.toUpperCase())} placeholder="SHOVEL" />
            <Field label="Tagline" max={LIMITS.tagline} value={tagline} onChange={setTagline} placeholder="One line. What is this haul?" />
            <Field label="Thesis" max={LIMITS.thesis} rows={7} value={thesis} onChange={setThesis} placeholder="Why these names, why together, why now." />
            {picks.map((p) => (
              <Field
                key={p.symbol}
                label={`Why ${p.symbol} · ${p.weight}%`}
                max={LIMITS.why}
                value={why[p.symbol] ?? ""}
                onChange={(v) => setWhy({ ...why, [p.symbol]: v })}
              />
            ))}
            <Field label="Risks" max={LIMITS.risks} rows={4} value={risks} onChange={setRisks} placeholder="What goes wrong, and how badly." />
            <div>
              <div className="label">Time horizon</div>
              <div className="seg mt-2">
                {HORIZONS.map((h) => (
                  <button key={h} type="button" className="seg-item" aria-pressed={horizon === h} aria-selected={horizon === h} onClick={() => setHorizon(h)}>
                    {HORIZON_LABEL[h]}
                  </button>
                ))}
              </div>
            </div>
            {textErrors.length > 0 && (
              <ul className="space-y-1 text-xs text-[var(--muted-foreground)]">
                {textErrors.map((e) => (
                  <li key={e}>· {e}</li>
                ))}
              </ul>
            )}
            <Nav back={() => setStep(0)} next={canThesis ? () => setStep(2) : undefined} nextLabel="Next · Fee" />
          </div>
          {preview}
        </div>
      )}

      {step === 2 && (
        <div className="mx-auto max-w-xl space-y-6">
          <div>
            <div className="label">Your fee, on buys only</div>
            <div className="mt-3 flex items-end gap-3">
              <BadgePercent size={28} variant="color" color="#0052FF" trigger="none" />
              <div className="display text-6xl text-[var(--accent-fg)]">{feePct(feeBps)}</div>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={25}
              value={feeBps}
              onChange={(e) => setFeeBps(Number(e.target.value))}
              aria-label="Creator fee"
              className="mt-6 h-2 w-full cursor-pointer accent-[var(--blue-500)]"
            />
            <div className="num mt-1 flex justify-between text-[10px] text-[var(--muted-foreground)]">
              <span>0%</span>
              <span>0.5%</span>
              <span>1%</span>
            </div>
          </div>
          <p className="text-sm text-[var(--muted-foreground)]">
            On a $100 buy you get <span className="num text-[var(--foreground)]">${(feeBps / 100).toFixed(2)}</span>. The platform takes{" "}
            <span className="num text-[var(--foreground)]">{feePct(PLATFORM_FEE_BPS)}</span>. Selling is free. The fee is frozen once you
            publish.
          </p>
          <div>
            <div className="label">Minimum buy (USD)</div>
            <div className="seg mt-2 w-full" role="group" aria-label="Minimum buy">
              {[5, 10, 25, 50, 100].map((n) => (
                <button
                  key={n}
                  type="button"
                  className="seg-item flex-1"
                  aria-selected={minBuy === n}
                  onClick={() => setMinBuy(n)}
                >
                  ${n}
                </button>
              ))}
            </div>
          </div>
          <Nav back={() => setStep(1)} next={() => setStep(3)} nextLabel="Next · Publish" />
        </div>
      )}

      {step === 3 && (
        <div className="mx-auto max-w-xl space-y-6">
          <div className="card card-pad space-y-4">
            <div>
              <div className="display text-3xl">{name || "Untitled"}</div>
              <div className="text-[var(--muted-foreground)]">{tagline}</div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {picks.map((p) => (
                <span key={p.symbol} className="chip gap-1.5 pl-1.5">
                  <StockLogo symbol={p.symbol} size={18} />
                  {p.symbol} {p.weight}%
                </span>
              ))}
            </div>
            <dl className="num grid grid-cols-3 gap-3 text-sm">
              <div>
                <div className="label">Fee</div>
                {feePct(feeBps)}
              </div>
              <div>
                <div className="label">Horizon</div>
                {horizon ? HORIZON_LABEL[horizon] : "—"}
              </div>
              <div>
                <div className="label">Min buy</div>
                ${minBuy}
              </div>
            </dl>
            {thesis && (
              <div>
                <div className="label">Thesis</div>
                <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">{thesis}</p>
              </div>
            )}
            {picks.some((p) => why[p.symbol]?.trim()) && (
              <div className="space-y-2">
                <div className="label">Why each name</div>
                {picks.map((p) =>
                  why[p.symbol]?.trim() ? (
                    <p key={p.symbol} className="text-sm leading-relaxed text-[var(--muted-foreground)]">
                      <span className="font-medium text-[var(--foreground)]">{p.symbol}</span> · {why[p.symbol]}
                    </p>
                  ) : null,
                )}
              </div>
            )}
            {risks && (
              <div>
                <div className="label">Risks</div>
                <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">{risks}</p>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="label">First buy</div>
            <div className="seg">
              <button type="button" className="seg-item" aria-selected={pay === "usdc"} onClick={() => setPay("usdc")}>
                With USDC
              </button>
              <button type="button" className="seg-item" aria-selected={pay === "stocks"} onClick={() => setPay("stocks")}>
                With stocks
              </button>
            </div>
            <p className="fine">
              {pay === "usdc"
                ? (network === "mainnet"
                  ? "We'll mint the haul, then buy the first units with USDC through Aerodrome."
                  : "We'll mint the haul, then buy the first units with Circle USDC through the testnet MockDex.")
                : (network === "mainnet"
                  ? "We'll mint the haul, then pull the official B20s from your wallet."
                  : "We'll mint the haul, then pull the mock stocks from your wallet. Use the faucet if you need inventory.")}
            </p>
            {pay === "stocks" && network !== "mainnet" && <FaucetButton />}
          </div>

          <label className="flex items-start gap-2.5 text-sm leading-relaxed">
            <input type="checkbox" className="check mt-1" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
            <span>
              I am not a US person or in a restricted region, and I understand this is a testnet demo. Historical numbers are not a
              forecast. Tokenized stocks give price exposure only.
            </span>
          </label>

          <TxAlert message={err} onDismiss={() => setErr("")} />

          {!address ? (
            <ConnectButton />
          ) : (
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn btn-ghost" onClick={() => setStep(2)}>
                Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!accept || !isEligible() || isPending || wait.isLoading || !canAssets || !canThesis}
                onClick={publish}
              >
                {isPending || wait.isLoading ? "Confirm in wallet…" : "Publish"}
                <CirclePlus size={16} variant="color" trigger="parent" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Nav({ back, next, nextLabel = "Next" }: { back?: () => void; next?: () => void; nextLabel?: string }) {
  return (
    <div className="flex flex-wrap gap-3">
      {back && (
        <button type="button" className="btn btn-ghost" onClick={back}>
          Back
        </button>
      )}
      {next && (
        <button type="button" className="btn btn-primary" onClick={next}>
          {nextLabel} <ArrowRight size={16} trigger="parent" />
        </button>
      )}
    </div>
  );
}
