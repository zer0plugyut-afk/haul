import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Logo } from "../components/Logo";
import { Pour } from "../components/Pour";
import { PriceTape } from "../components/PriceTape";
import { ConnectButton } from "../components/ConnectButton";
import { DISCLAIMER } from "../contracts";

export function Landing() {
  return (
    <div className="min-h-dvh bg-white">
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo href="/" />
          <nav className="flex items-center gap-2">
            <Link to="/explore" className="app-nav-link hidden sm:inline">Explore</Link>
            <Link to="/docs" className="app-nav-link hidden sm:inline">Docs</Link>
            <ConnectButton />
          </nav>
        </div>
      </header>
      <PriceTape />
      <section className="relative mx-auto grid min-h-[calc(100dvh-8rem)] max-w-6xl items-center gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1.05fr_1fr]">
        <div className="relative z-10 space-y-6">
          <motion.p className="label text-[var(--accent-fg)]" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            Tokenized stocks on Base
          </motion.p>
          <motion.h1
            className="display text-[clamp(48px,9vw,92px)]"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            Pour your picks into one haul.
          </motion.h1>
          <motion.p
            className="max-w-xl text-lg leading-relaxed text-[var(--muted-foreground)]"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
          >
            Pick two to six Coinbase stock tokens, set the weights, and mint a single fully-backed index. Anyone can
            follow it. Redeem anytime, no house, no bets.
          </motion.p>
          <motion.div className="flex flex-wrap gap-3" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
            <Link to="/create" className="btn btn-primary">Start a haul</Link>
            <Link to="/explore" className="btn btn-ghost">Explore hauls</Link>
          </motion.div>
          <p className="fine max-w-md">{DISCLAIMER}</p>
        </div>
        <div className="relative h-[min(620px,70dvh)] min-h-[380px]">
          <Pour />
          <p className="fine pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2">Move your cursor to stir the haul</p>
        </div>
      </section>
    </div>
  );
}
