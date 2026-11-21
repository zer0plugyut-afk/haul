import { FACTORY_ADDRESS, FAUCET_ADDRESS, MOCKS, PLATFORM_FEE_BPS } from "../contracts";
import { feePct } from "../lib/format";

export function Docs() {
  return (
    <article className="mx-auto max-w-2xl space-y-6">
      <p className="label">Docs</p>
      <h1 className="display text-5xl">How Haul works</h1>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Mint</h2>
        <p className="leading-relaxed text-[var(--muted-foreground)]">
          A haul is an ERC-20 with a frozen list of two to six component stock tokens and a fixed number of units of each
          per haul token. When you mint, you deposit those exact amounts. Newly minted haul tokens are split: a creator fee
          (default 0.5%) and a {feePct(PLATFORM_FEE_BPS)} platform fee go to the creator and the platform, and you receive
          the rest. The vault stays fully backed by the deposits.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Redeem</h2>
        <p className="leading-relaxed text-[var(--muted-foreground)]">
          Burn your haul tokens and the contract sends your pro-rata share of every underlying stock back to your wallet.
          Redeeming is free and cannot be paused.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Prices and history</h2>
        <p className="leading-relaxed text-[var(--muted-foreground)]">
          Display prices come from Coinbase’s tokenized-stock NAV (Chainlink-based reference values) and from historical
          daily closes used only for the backtest. They are not bids, asks, or a promise of execution. A stale NAV is
          flagged; minting on mainnet should wait until the feed is fresh.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Testnet</h2>
        <p className="leading-relaxed text-[var(--muted-foreground)]">
          This deployment is on Base Sepolia. The five mock stocks (AAPLc, NVDAc, TSLAc, MSFTc, GOOGLc) and the faucet are
          test stand-ins, not issuer-backed securities. Factory <code className="num text-sm">{FACTORY_ADDRESS}</code>,
          faucet <code className="num text-sm">{FAUCET_ADDRESS}</code>.
        </p>
        <ul className="fine space-y-1">
          {Object.entries(MOCKS).map(([s, a]) => (
            <li key={s}>
              {s}: <span className="num">{a}</span>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
