import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { parseUnits } from "viem";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { haulFactoryAbi } from "../abi";
import { BacktestView } from "../components/BacktestView";
import { ConnectButton } from "../components/ConnectButton";
import { FaucetButton } from "../components/FaucetButton";
import { StockLogo } from "../components/StockLogo";
import {
  DEFAULT_CREATOR_FEE_BPS,
  DEFAULT_MIN_BUY_USD,
  FACTORY_ADDRESS,
  MOCKS,
  MOCK_SYMBOLS,
  type MockSymbol,
} from "../contracts";
import { fetchBacktest, fetchStocks, underlyingTicker, type Backtest, type Stock } from "../lib/api";
import { isEligible } from "../lib/eligibility";
import { usd } from "../lib/format";

type Pick = { symbol: MockSymbol; weight: number };

export function Create() {
  const nav = useNavigate();
  const { address } = useAccount();
  const stocks = useQuery({ queryKey: ["stocks"], queryFn: fetchStocks, staleTime: 60_000 });
  const [q, setQ] = useState("");
  const [picks, setPicks] = useState<Pick[]>([
    { symbol: "NVDAc", weight: 25 },
    { symbol: "AAPLc", weight: 25 },
    { symbol: "MSFTc", weight: 20 },
    { symbol: "GOOGLc", weight: 20 },
    { symbol: "TSLAc", weight: 10 },
  ]);
  const [name, setName] = useState("Mag 5");
  const [symbol, setSymbol] = useState("MAG5");
  const [tagline, setTagline] = useState("A concentrated mega-cap haul of the names everyone already watches.");
  const [horizon, setHorizon] = useState<1 | 3 | 5>(3);
  const [minBuy, setMinBuy] = useState(DEFAULT_MIN_BUY_USD);
  const [feeBps, setFeeBps] = useState(DEFAULT_CREATOR_FEE_BPS);
  const [bt, setBt] = useState<Backtest | null>(null);
  const [loadingBt, setLoadingBt] = useState(false);
  const [err, setErr] = useState("");
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const wait = useWaitForTransactionReceipt({ hash });

  const catalog = (stocks.data ?? []).filter((s) => MOCK_SYMBOLS.includes(s.symbol as MockSymbol));
  const filtered = catalog.filter((s) => {
    const t = q.toLowerCase();
    return !t || s.symbol.toLowerCase().includes(t) || s.name.toLowerCase().includes(t);
  });

  const totalW = picks.reduce((s, p) => s + p.weight, 0);
  const canMint = picks.length >= 2 && picks.length <= 6 && Math.abs(totalW - 100) < 0.05 && name && symbol && isEligible();

  const runPreview = async () => {
    setLoadingBt(true);
    setErr("");
    try {
      const data = await fetchBacktest(
        picks.map((p) => ({ ticker: underlyingTicker(p.symbol), weight: p.weight / totalW })),
      );
      setBt(data);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Backtest failed");
    } finally {
      setLoadingBt(false);
    }
  };

  const units = useMemo(() => {
    const bySym = new Map((stocks.data ?? []).map((s) => [s.symbol, s]));
    return picks.map((p) => {
      const nav = bySym.get(p.symbol)?.nav_price || 0;
      if (!nav) return 1n;
      const raw = (p.weight / 100) * 1e8 / nav;
      return BigInt(Math.max(1, Math.round(raw)));
    });
  }, [picks, stocks.data]);

  const create = async () => {
    setErr("");
    if (!address || !canMint) return;
    try {
      const tokens = picks.map((p) => MOCKS[p.symbol] as `0x${string}`);
      const tx = await writeContractAsync({
        address: FACTORY_ADDRESS,
        abi: haulFactoryAbi,
        functionName: "createHaul",
        args: [name, symbol, tagline, tokens, units, feeBps, parseUnits(String(minBuy), 18), horizon],
      });
      void tx;
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Create failed");
    }
  };

  useEffect(() => {
    if (wait.isSuccess) nav("/explore");
  }, [wait.isSuccess, nav]);

  const add = (s: Stock) => {
    if (picks.length >= 6) return;
    if (picks.some((p) => p.symbol === s.symbol)) return;
    if (!MOCK_SYMBOLS.includes(s.symbol as MockSymbol)) return;
    const next = [...picks, { symbol: s.symbol as MockSymbol, weight: 0 }];
    const even = Math.floor(100 / next.length);
    setPicks(next.map((p, i) => ({ ...p, weight: i === next.length - 1 ? 100 - even * (next.length - 1) : even })));
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="space-y-5">
        <div>
          <p className="label">Create</p>
          <h1 className="display mt-2 text-5xl">Pack a haul</h1>
          <p className="mt-3 text-[var(--muted-foreground)]">Two to six stocks, frozen weights, fully backed. Testnet mints use the five mock stocks below.</p>
        </div>
        <input className="field" placeholder="Search AAPL, NVDA, Tesla…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          {filtered.map((s) => (
            <button key={s.symbol} type="button" className="chip hover:border-[var(--blue-400)]" onClick={() => add(s)}>
              <StockLogo symbol={s.symbol} size={18} />
              {s.symbol}
              {s.nav_price ? <span className="num">{usd(s.nav_price)}</span> : null}
            </button>
          ))}
        </div>
        <div className="card card-pad space-y-4">
          {picks.map((p, i) => (
            <div key={p.symbol} className="flex items-center gap-3">
              <StockLogo symbol={p.symbol} />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between text-sm font-medium">
                  <span>{p.symbol}</span>
                  <span className="num">{p.weight}%</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={90}
                  value={p.weight}
                  onChange={(e) => {
                    const next = [...picks];
                    next[i] = { ...p, weight: Number(e.target.value) };
                    setPicks(next);
                  }}
                  className="w-full accent-[#0052FF]"
                />
              </div>
              <button type="button" className="fine" onClick={() => setPicks(picks.filter((x) => x.symbol !== p.symbol))}>
                Remove
              </button>
            </div>
          ))}
          <p className={`fine ${Math.abs(totalW - 100) < 0.05 ? "" : "text-loss"}`}>Weights total {totalW.toFixed(0)}%</p>
        </div>
        <FaucetButton />
      </div>

      <div className="space-y-5">
        <div className="card card-pad grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm sm:col-span-2">
            Name
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="space-y-1 text-sm">
            Symbol
            <input className="field" value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} />
          </label>
          <label className="space-y-1 text-sm">
            Horizon
            <select className="field" value={horizon} onChange={(e) => setHorizon(Number(e.target.value) as 1 | 3 | 5)}>
              <option value={1}>1Y</option>
              <option value={3}>3Y</option>
              <option value={5}>5Y</option>
            </select>
          </label>
          <label className="space-y-1 text-sm sm:col-span-2">
            Thesis line
            <input className="field" value={tagline} onChange={(e) => setTagline(e.target.value)} />
          </label>
          <label className="space-y-1 text-sm">
            Min buy (USD)
            <input className="field" type="number" min={1} value={minBuy} onChange={(e) => setMinBuy(Number(e.target.value))} />
          </label>
          <label className="space-y-1 text-sm">
            Creator fee
            <select className="field" value={feeBps} onChange={(e) => setFeeBps(Number(e.target.value))}>
              <option value={0}>0%</option>
              <option value={25}>0.25%</option>
              <option value={50}>0.5%</option>
              <option value={100}>1%</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-ghost" onClick={runPreview} disabled={picks.length < 2 || loadingBt}>
            {loadingBt ? "Running backtest…" : "Preview performance"}
          </button>
          {!address ? (
            <ConnectButton />
          ) : (
            <button type="button" className="btn btn-primary" disabled={!canMint || isPending || wait.isLoading} onClick={create}>
              {isPending || wait.isLoading ? "Creating…" : wait.isSuccess ? "Created" : "Mint this haul"}
            </button>
          )}
        </div>
        {err && <p className="fine text-loss">{err}</p>}
        {bt && !bt.error && <BacktestView a={bt} compact />}
        {bt?.error && <p className="callout callout-warn">{bt.error}</p>}
      </div>
    </div>
  );
}
