import { useMemo, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useReadContract, useReadContracts } from "wagmi";
import {
  ArrowRight,
  BadgePercent,
  CircleCheck,
  CirclePlus,
  FileText,
  HandCoins,
  LockOpen,
  PackageCheck,
  ShieldCheck,
  Repeat,
  ChartLine,
  UsersRound,
} from "kubai-icons-react";
import { Logo } from "../components/Logo";
import { Pour } from "../components/Pour";
import { HeroChart } from "../components/HeroChart";
import { PriceTape } from "../components/PriceTape";
import { ConnectButton } from "../components/ConnectButton";
import { HaulCard } from "../components/HaulCard";
import { HaulFlow } from "../components/HaulFlow";
import { haulAbi, haulFactoryAbi } from "../abi";
import {
  DISCLAIMER,
  EXPLORER,
  FACTORY_ADDRESS,
  MOCK_BY_SEPOLIA,
  MOCK_LIST,
  X_URL,
  ZAPPER_ADDRESS,
} from "../contracts";
import { fetchStocks, type Stock } from "../lib/api";
import { compact } from "../lib/format";
import { computeWeights, priceMap, type HaulView } from "../lib/hauls";

const STEPS = [
  { icon: CirclePlus, title: "Pick 2–6 stocks", text: "Official Coinbase B20s on Base. Set frozen weights that sum to 100%." },
  { icon: FileText, title: "Write the thesis", text: "Name it, say why these names belong together, and pick a horizon." },
  { icon: BadgePercent, title: "Earn on every mint", text: "Your fee, 0–1%, is taken in haul tokens when someone buys. Selling is free." },
  { icon: PackageCheck, title: "Redeem in-kind", text: "Burn the haul and get the underlying stocks back, pro-rata. No house, no bets." },
];

const MAINNET = [
  { icon: HandCoins, title: "Approve USDC", text: "The buyer approves native Base USDC to the zapper for maxUsdc — the same entry point as testnet." },
  { icon: ArrowRight, title: "Swap on Aerodrome", text: "Each component is bought USDC → B20 through Aerodrome’s router or routing API. Direct or multi-hop, as the route returns." },
  { icon: ShieldCheck, title: "Slippage and a deadline", text: "Every leg has an amountOutMin from the quote plus a slippage cap, and the zap carries a deadline. One failed leg reverts the whole mint." },
  { icon: PackageCheck, title: "Mint the haul", text: "Once the zapper holds the components, it calls Haul.mint. The vault, weights, and share math do not change." },
  { icon: BadgePercent, title: "Fees on mint", text: "Creator fee (0–1%) and the 0.25% platform fee are taken in haul tokens on the way in, same as Sepolia." },
  { icon: LockOpen, title: "Redeem stays in-kind", text: "Burn haul tokens, receive the underlying B20s pro rata. There is no USDC redeem path on testnet or mainnet." },
];

const PROGRAMMABLE = [
  { icon: Repeat, title: "Auto-rebalance", text: "Each haul has frozen target weights and a 5% drift band. Anyone can call rebalance() once a name drifts past the band. Swaps go through MockDex with a slippage cap, and the caller is paid a 0.10% USDC keeper reward.", href: "/explore", cta: "See hauls" },
  { icon: ChartLine, title: "Live NAV vs mint price", text: "Every haul page shows NAV from the vault’s holdings next to the MockDex mint price, and a backtest at target weights — the same history API as the hero chart.", href: "/explore", cta: "Open a haul" },
  { icon: UsersRound, title: "Creator leaderboard", text: "Creators are ranked by the backtested performance of their hauls, then by estimated fees earned on mints. Each creator has a public page.", href: "/creators", cta: "View leaders" },
];

const TRUST = [
  { icon: ShieldCheck, title: "Pausable mint", text: "A pauser can halt new mints. The vault stays solvent; existing holders are not trapped." },
  { icon: LockOpen, title: "Redeem always on", text: "Redeem stays available even when minting is paused. You can always exit in-kind." },
  { icon: CircleCheck, title: "Verified contracts", text: "Factory and zapper are Sourcify exact-match on Base Sepolia, with fee caps and an allowlist." },
];

const FAQ = [
  {
    q: "What is a haul?",
    a: "A fully-backed ERC-20 basket of two to six Coinbase tokenized stocks. Minting deposits the underlyings into the vault; redeeming burns your haul and returns them pro-rata.",
  },
  {
    q: "Are these real stocks?",
    a: "On Base mainnet, Coinbase B20s are the official tokenized form of those names. This demo stays on Base Sepolia with mocks that mirror the official list, icons, and NAVs. They are not issuer-backed securities.",
  },
  {
    q: "How do creators and holders earn?",
    a: "Creators set a 0–1% fee on buys, paid in haul tokens. Holders own the underlyings one-for-one, including any dividend adjustment via the token multiplier. Redeeming is free.",
  },
  {
    q: "Can minting be paused?",
    a: "Yes. The owner or pauser can pause minting globally or on a single haul. Redeem is never paused. Testnet minting may still work when official NAVs look stale over a weekend.",
  },
  {
    q: "What changes on mainnet?",
    a: "The vault, mint, fees, and in-kind redeem stay the same. The only swap leg that changes is USDC to each stock token: on Sepolia the zapper buys from a MockDex; on mainnet that call is replaced by Aerodrome’s router or routing API, with slippage limits and a deadline. This site’s contracts stay on Base Sepolia until that adapter is implemented and reviewed.",
  },
  {
    q: "Who can use Haul?",
    a: "The app is for eligible non-US persons. It is a testnet demo, not investment advice, and not available to US persons or restricted regions.",
  },
];

function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function SectionHead({ eyebrow, title, lede }: { eyebrow: string; title: ReactNode; lede: string }) {
  return (
    <div className="grid gap-4 px-5 sm:px-8 lg:grid-cols-2 lg:items-end">
      <div>
        <p className="label text-[var(--accent-fg)]">{eyebrow}</p>
        <h2 className="text-section mt-2">{title}</h2>
      </div>
      <p className="max-w-lg text-[17px] leading-relaxed text-[var(--muted-foreground)] lg:justify-self-end">{lede}</p>
    </div>
  );
}

function Strip() {
  return <div className="strip-pattern h-8 border-y border-[var(--line)]" aria-hidden />;
}

function useHaulViews(): HaulView[] {
  const list = useReadContract({ address: FACTORY_ADDRESS, abi: haulFactoryAbi, functionName: "hauls" });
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
      { address: h, abi: haulAbi, functionName: "horizon" } as const,
      { address: h, abi: haulAbi, functionName: "tokens" } as const,
      { address: h, abi: haulAbi, functionName: "unitsPerHaul" } as const,
      { address: h, abi: haulAbi, functionName: "holders" } as const,
      { address: h, abi: haulAbi, functionName: "totalSupply" } as const,
      { address: h, abi: haulAbi, functionName: "createdAt" } as const,
      { address: h, abi: haulAbi, functionName: "mintingPaused" } as const,
    ]),
    query: { enabled: hauls.length > 0 },
  });
  const stocks = useQuery({ queryKey: ["stocks"], queryFn: fetchStocks, staleTime: 60_000 });
  const px = priceMap(stocks.data as Stock[] | undefined);
  return useMemo(() => {
    const r = meta.data;
    return hauls.map((h, i) => {
      const b = i * 14;
      const tokens = (r?.[b + 8]?.result as `0x${string}`[] | undefined) ?? [];
      const units = (r?.[b + 9]?.result as bigint[] | undefined) ?? [];
      const symbols = tokens.map((t) => MOCK_BY_SEPOLIA[t.toLowerCase()]?.symbol ?? t);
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
}

export function Landing() {
  const views = useHaulViews();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [openPour, setOpenPour] = useState(0);
  const [pourKey, setPourKey] = useState(0);
  const live = views.length;
  const tvl = views.reduce((s, v) => s + (v.tvl || 0), 0);
  const featured = [...views].sort((a, b) => b.tvl - a.tvl || b.createdAt - a.createdAt);
  const heroCard = featured[0];
  const row = featured.slice(0, 3);

  return (
    <div className="min-h-dvh bg-white text-[var(--foreground)]">
      <section className="hero-frame">
        <div className="hero-glow" />
        <div className="dot-grid pointer-events-none absolute inset-x-0 top-0 z-[1] h-[70%] opacity-70" />

        <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center gap-4 px-5 py-4 sm:px-8">
          <Logo href="/" />
          <nav className="ml-6 hidden items-center gap-6 text-sm text-[var(--muted-foreground)] md:flex">
            <a href="#how" className="hover:text-[var(--foreground)]">How it works</a>
            <a href="#pour" className="hover:text-[var(--foreground)]">The pour</a>
            <a href="#flow" className="hover:text-[var(--foreground)]">The vault</a>
            <a href="#programmable" className="hover:text-[var(--foreground)]">Programmable</a>
            <a href="#mainnet" className="hover:text-[var(--foreground)]">On mainnet</a>
            <Link to="/explore" className="hover:text-[var(--foreground)]">Explore</Link>
            <a href="#faq" className="hover:text-[var(--foreground)]">FAQ</a>
          </nav>
          <div className="ml-auto">
            <ConnectButton />
          </div>
        </header>

        <div className="relative z-10 mx-auto grid w-full max-w-6xl items-start gap-10 px-5 pb-16 pt-4 sm:px-8 lg:grid-cols-2 lg:gap-14 lg:pb-20">
          <div className="lg:pt-2">
            <motion.h1
              className="text-hero max-w-xl"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            >
              Pour your picks
              <br />
              into <span className="text-[var(--blue-500)]">one haul.</span>
              <br />
              <span className="text-[var(--muted-foreground)]">Your keys.</span>
            </motion.h1>
            <motion.p
              className="mt-5 max-w-lg text-[17px] leading-relaxed text-[var(--muted-foreground)]"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
            >
              Pick two to six Coinbase stock tokens, set the weights, and mint a single fully-backed index. Anyone can follow it. Redeem anytime, no house, no bets.
            </motion.p>
            <motion.div
              className="mt-7 flex flex-wrap gap-3"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 }}
            >
              <Link to="/create" className="pill-cta inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-medium">
                Start a haul <ArrowRight size={16} trigger="parent" />
              </Link>
              <Link to="/explore" className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--foreground)]/15 bg-white px-6 text-sm font-medium hover:bg-[var(--blue-50)]">
                Explore hauls
              </Link>
            </motion.div>
            <p className="fine mt-5 max-w-md">{DISCLAIMER}</p>
          </div>

          <motion.div
            className="w-full"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16, duration: 0.7 }}
          >
            <HeroChart view={heroCard} />
          </motion.div>
        </div>
      </section>

      <PriceTape />

      <section className="border-y border-[var(--line)] bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-3 divide-x divide-[var(--line)] frame-rails">
          {[
            { k: "Live hauls", v: live ? String(live) : "—" },
            { k: "Official B20s", v: String(MOCK_LIST.length) },
            { k: "TVL (testnet)", v: tvl ? compact(tvl) : "—" },
          ].map((s) => (
            <div key={s.k} className="px-4 py-7 sm:px-8 sm:py-9">
              <div className="label">{s.k}</div>
              <div className="text-section mt-1 text-[var(--blue-500)] !text-[clamp(1.75rem,3vw,2.75rem)]">{s.v}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="mx-auto max-w-6xl frame-rails">
        <Strip />
        <section id="pour" className="scroll-mt-20 px-5 py-16 sm:px-8 sm:py-24">
          <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
            <div>
              <p className="label text-[var(--accent-fg)]">The pour</p>
              <h2 className="text-section mt-2">Pour it. The whole haul.</h2>
              <p className="mt-4 max-w-md text-[17px] leading-relaxed text-[var(--muted-foreground)]">
                Names fall into the bag the same way a haul is minted: every official B20 you picked, in one token you can redeem in-kind.
              </p>
              <div className="pour-acc mt-8 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                {STEPS.map((item, i) => {
                  const open = openPour === i;
                  return (
                    <div key={item.title}>
                      <button
                        type="button"
                        className="flex w-full items-center justify-between gap-4 py-4 text-left"
                        aria-expanded={open}
                        onClick={() => setOpenPour(open ? -1 : i)}
                      >
                        <span className="flex items-center gap-3">
                          <span className="icon-well !h-10 !w-10 !rounded-xl">
                            <item.icon size={20} variant="color" color="#0052FF" trigger="none" />
                          </span>
                          <span className="text-lg font-medium tracking-tight">{item.title}</span>
                        </span>
                        <span className={`num text-xl text-[var(--muted-foreground)] transition ${open ? "rotate-45" : ""}`}>+</span>
                      </button>
                      <div className={`overflow-hidden pb-4 text-sm leading-relaxed text-[var(--muted-foreground)] ${open ? "block" : "hidden"}`}>
                        {item.text}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="pour-panel">
              <div className="pour-stage">
                <Pour key={pourKey} />
              </div>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-white/80">Move your cursor to stir the haul.</p>
                <button type="button" className="pour-again" onClick={() => setPourKey((k) => k + 1)}>
                  Pour again
                </button>
              </div>
            </div>
          </div>
        </section>

        <Strip />
        <section id="how" className="scroll-mt-20 py-16 sm:py-24">
          <SectionHead
            eyebrow="How it works"
            title="Pack it. Hold it. Your keys."
            lede="A haul is just a vault: the stocks go in, one ERC-20 comes out, and redeem unwinds it. Fees only land on the way in."
          />
          <div className="mt-10 grid border-y border-[var(--line)] sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <Reveal
                key={s.title}
                delay={i * 0.06}
                className={`feature-cell flex min-h-64 flex-col gap-8 p-6 sm:p-8 ${i < 3 ? "lg:border-r lg:border-[var(--line)]" : ""} ${i % 2 === 0 ? "sm:border-r sm:border-[var(--line)] lg:border-r" : ""}`}
              >
                <div className="icon-well">
                  <s.icon size={26} variant="color" trigger="none" />
                </div>
                <div className="mt-auto">
                  <div className="num mb-2 text-[11px] text-[var(--muted-foreground)]">0{i + 1}</div>
                  <h3 className="text-xl font-medium tracking-tight">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <Strip />
        <section id="flow" className="scroll-mt-20 py-16 sm:py-24">
          <SectionHead
            eyebrow="The vault"
            title="Stocks in. One token out."
            lede="Each haul is fully backed. On Sepolia, USDC buys go through a MockDex. On mainnet the same zapper would swap USDC into each B20 through Aerodrome, then mint. Redeem stays in-kind."
          />
          <Reveal className="px-5 pt-10 sm:px-8">
            <div className="rounded-[1.6rem] border border-[var(--line)] bg-[var(--blue-50)]/40 px-2 py-8 sm:px-8">
              <HaulFlow />
              <p className="fine mt-3 text-center">Official B20s on the left, USDC on the right — both settle into one haul token.</p>
            </div>
          </Reveal>
        </section>


        <Strip />
        <section id="programmable" className="scroll-mt-20 py-16 sm:py-24">
          <SectionHead
            eyebrow="Programmable"
            title="Weights that can move. Value you can read. Creators you can rank."
            lede="A haul is an ERC-20 index token: it can rebalance in public, show a live NAV against the mint price, and appear on a creator leaderboard."
          />
          <div className="mt-10 grid border-y border-[var(--line)] sm:grid-cols-2 lg:grid-cols-3">
            {PROGRAMMABLE.map((s, i) => (
              <Reveal
                key={s.title}
                delay={i * 0.05}
                className={`feature-cell flex min-h-64 flex-col gap-8 border-[var(--line)] p-6 sm:p-8 ${i < 2 ? "lg:border-r" : ""} ${i === 0 ? "sm:border-r" : ""}`}
              >
                <div className="icon-well">
                  <s.icon size={26} variant="color" color="#0052FF" trigger="none" />
                </div>
                <div className="mt-auto">
                  <div className="num mb-2 text-[11px] text-[var(--muted-foreground)]">0{i + 1}</div>
                  <h3 className="text-xl font-medium tracking-tight">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">{s.text}</p>
                  <Link to={s.href} className="mt-5 inline-block text-sm font-medium text-[var(--accent-fg)] hover:underline">
                    {s.cta}
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <Strip />
        <section id="mainnet" className="scroll-mt-20 py-16 sm:py-24">
          <SectionHead
            eyebrow="On mainnet"
            title="Same vault. Aerodrome does the swap."
            lede="Sepolia uses HaulZapper plus a MockDex so you can try a USDC buy today. On Base mainnet, the MockDex is replaced by Aerodrome — its router contract or routing API. Everything else stays the same."
          />
          <div className="mt-10 grid border-y border-[var(--line)] sm:grid-cols-2 lg:grid-cols-3">
            {MAINNET.map((s, i) => (
              <Reveal
                key={s.title}
                delay={i * 0.05}
                className={`feature-cell flex min-h-56 flex-col gap-8 border-[var(--line)] p-6 sm:p-8 ${i % 2 === 0 ? "sm:border-r" : ""} ${i < 3 ? "lg:border-b" : ""} ${i % 3 !== 2 ? "lg:border-r" : ""}`}
              >
                <div className="icon-well">
                  <s.icon size={26} variant="color" trigger="none" />
                </div>
                <div className="mt-auto">
                  <div className="num mb-2 text-[11px] text-[var(--muted-foreground)]">0{i + 1}</div>
                  <h3 className="text-xl font-medium tracking-tight">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="fine px-5 pt-6 sm:px-8">
            Live contracts stay on Base Sepolia until the Aerodrome adapter is implemented and reviewed. Native mainnet USDC is 0x8335…7c97.
          </p>
        </section>


        {heroCard && (
          <>
            <Strip />
            <section className="py-16 sm:py-24">
              <SectionHead
                eyebrow="A haul, in one card"
                title="Fully backed, publicly followable."
                lede="Each haul shows its mix, fee, and how the basket would have done versus the market. Open any card to mint or redeem."
              />
              <div className="relative mx-auto mt-10 max-w-md px-5 sm:px-0">
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                  className="relative z-10"
                >
                  <HaulCard haul={heroCard} i={0} />
                </motion.div>
                <div className="pointer-events-none absolute inset-4 -z-0 translate-x-4 translate-y-6 rounded-3xl bg-[var(--blue-50)]" aria-hidden />
              </div>
            </section>
          </>
        )}

        {row.length > 0 && (
          <>
            <Strip />
            <section className="space-y-8 py-16 sm:py-24">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <SectionHead eyebrow="Live on Sepolia" title="Featured hauls." lede="Demo indexes packed from the official B20 list. Same contracts the app uses." />
                <Link to="/explore" className="frosted mx-5 inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium sm:mx-8">
                  See all <ArrowRight size={16} trigger="parent" />
                </Link>
              </div>
              <div className="grid gap-4 px-5 sm:px-8 md:grid-cols-3">
                {row.map((h, i) => (
                  <Reveal key={h.address} delay={i * 0.08}>
                    <HaulCard haul={h} i={i} />
                  </Reveal>
                ))}
              </div>
            </section>
          </>
        )}

        <Strip />
        <section className="grid gap-px bg-[var(--line)] sm:grid-cols-2">
          <Reveal className="feature-cell flex flex-col gap-5 bg-white p-8 sm:p-12">
            <div className="icon-well">
              <HandCoins size={26} variant="color" trigger="none" />
            </div>
            <h3 className="text-section !text-[clamp(1.6rem,3vw,2.25rem)]">Creators earn on the way in.</h3>
            <p className="max-w-md leading-relaxed text-[var(--muted-foreground)]">
              Set a fee between 0% and 1% when you publish. It is taken in haul tokens on every mint, then frozen. The
              platform takes 0.25%. There is no fee to redeem.
            </p>
          </Reveal>
          <Reveal delay={0.08} className="feature-cell flex flex-col gap-5 bg-white p-8 sm:p-12">
            <div className="icon-well">
              <PackageCheck size={26} variant="color" trigger="none" />
            </div>
            <h3 className="text-section !text-[clamp(1.6rem,3vw,2.25rem)]">Holders keep the underlying.</h3>
            <p className="max-w-md leading-relaxed text-[var(--muted-foreground)]">
              Every haul token is backed by the stocks in the vault. Dividends, if any, accrue through the token
              multiplier. Redeem and the basket comes back to your wallet, in-kind — never as a cash IOU.
            </p>
          </Reveal>
        </section>

        <Strip />
        <section className="py-16 sm:py-24">
          <SectionHead
            eyebrow="Security"
            title="Built so you can leave."
            lede="Mint can pause. Redeem cannot. The contracts that matter are verified, capped, and allowlisted."
          />
          <div className="mt-10 grid border-y border-[var(--line)] md:grid-cols-3">
            {TRUST.map((s, i) => (
              <Reveal
                key={s.title}
                delay={i * 0.06}
                className={`feature-cell flex min-h-56 flex-col gap-6 p-6 sm:p-8 ${i < 2 ? "md:border-r md:border-[var(--line)]" : ""}`}
              >
                <div className="icon-well">
                  <s.icon size={26} variant="color" trigger="none" />
                </div>
                <div className="mt-auto">
                  <h3 className="text-xl font-medium tracking-tight">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="fine px-5 pt-6 sm:px-8">
            Factory{" "}
            <a className="num text-[var(--accent-fg)] hover:underline" href={`${EXPLORER}/address/${FACTORY_ADDRESS}`} target="_blank" rel="noreferrer">
              {FACTORY_ADDRESS.slice(0, 6)}…{FACTORY_ADDRESS.slice(-4)}
            </a>{" "}
            · Zapper{" "}
            <a className="num text-[var(--accent-fg)] hover:underline" href={`${EXPLORER}/address/${ZAPPER_ADDRESS}`} target="_blank" rel="noreferrer">
              {ZAPPER_ADDRESS.slice(0, 6)}…{ZAPPER_ADDRESS.slice(-4)}
            </a>{" "}
            · Sourcify exact match · Base Sepolia
          </p>
        </section>

        <Strip />
        <section id="faq" className="scroll-mt-20 px-5 py-16 sm:px-8 sm:py-24">
          <SectionHead eyebrow="FAQ" title="Questions, answered." lede="Short version: it is a vault, not a fund, and this deployment is testnet only." />
          <div className="mt-10 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {FAQ.map((f, i) => (
              <div key={f.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left text-lg font-medium tracking-tight"
                  aria-expanded={openFaq === i}
                >
                  {f.q}
                  <span className={`num text-xl font-normal text-[var(--muted-foreground)] transition ${openFaq === i ? "rotate-45" : ""}`}>+</span>
                </button>
                <motion.div initial={false} animate={{ height: openFaq === i ? "auto" : 0, opacity: openFaq === i ? 1 : 0 }} className="overflow-hidden">
                  <p className="max-w-2xl pb-5 text-sm leading-relaxed text-[var(--muted-foreground)]">{f.a}</p>
                </motion.div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <footer className="relative isolate overflow-hidden border-t border-[var(--line)]">
        <div className="hero-glow opacity-80" />
        <div className="relative mx-auto flex max-w-6xl flex-col items-center px-5 py-24 text-center sm:px-6">
          <p className="label text-[var(--accent-fg)]">Ready when you are</p>
          <h2 className="text-section mt-3 max-w-2xl">Pour the names you already believe in.</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/create" className="pill-cta inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-medium">
              Start a haul <ArrowRight size={16} trigger="parent" />
            </Link>
            <Link to="/explore" className="frosted inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-medium">
              Explore hauls
            </Link>
          </div>
        </div>
        <div className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 pb-8 text-xs text-[var(--muted-foreground)] sm:px-6">
          <Logo href="/" />
          <div className="flex flex-wrap gap-4">
            <Link to="/docs" className="hover:text-[var(--foreground)]">Docs</Link>
            <Link to="/risk" className="hover:text-[var(--foreground)]">Risks</Link>
            <Link to="/terms" className="hover:text-[var(--foreground)]">Terms</Link>
            <a href={X_URL} target="_blank" rel="noreferrer" className="hover:text-[var(--foreground)]">
              X @hack_sometimes
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
