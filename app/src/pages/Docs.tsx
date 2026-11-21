import {
  DEX_ADDRESS,
  FACTORY_ADDRESS,
  FAUCET_ADDRESS,
  MOCK_LIST,
  PLATFORM_FEE_BPS,
  USDC_MAINNET,
  USDC_SEPOLIA,
  ZAPPER_ADDRESS,
} from "../contracts";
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
          This deployment is on Base Sepolia. Each mock uses the official Coinbase B20 symbol, 8 decimals, and maps to the
          real Base mainnet token so the UI can show the official name, icon and NAV. They are test stand-ins, not
          issuer-backed securities. You can buy a haul with Circle USDC on Sepolia through a MockDex; redeeming is always
          in-kind. On mainnet a zap would route through Aerodrome or Uniswap with native USDC{" "}
          <code className="num text-sm">{USDC_MAINNET}</code>.
        </p>
        <dl className="fine grid gap-1">
          <div>Factory <code className="num">{FACTORY_ADDRESS}</code></div>
          <div>Faucet <code className="num">{FAUCET_ADDRESS}</code></div>
          <div>MockDex <code className="num">{DEX_ADDRESS}</code></div>
          <div>HaulZapper <code className="num">{ZAPPER_ADDRESS}</code></div>
          <div>Circle USDC <code className="num">{USDC_SEPOLIA}</code></div>
        </dl>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-[var(--muted-foreground)]">
              <tr>
                <th className="py-1 pr-3 font-medium">Symbol</th>
                <th className="py-1 pr-3 font-medium">Official name</th>
                <th className="py-1 pr-3 font-medium">Sepolia mock</th>
                <th className="py-1 font-medium">Mainnet B20</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_LIST.map((m) => (
                <tr key={m.symbol} className="border-t border-[var(--border)]">
                  <td className="py-1.5 pr-3 font-medium">{m.symbol}</td>
                  <td className="py-1.5 pr-3">{m.name}</td>
                  <td className="num py-1.5 pr-3 text-xs">{m.sepolia}</td>
                  <td className="num py-1.5 text-xs">{m.mainnet}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </article>
  );
}
