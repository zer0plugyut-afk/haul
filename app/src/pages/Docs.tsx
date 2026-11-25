import {
  DEX_ADDRESS,
  EXPLORER,
  MAINNET_EXPLORER,
  MOCK_LIST,
  PLATFORM_FEE_BPS,
  USDC_MAINNET,
} from "../contracts";
import { useAddresses } from "../lib/net";
import { feePct, shortAddr } from "../lib/format";

export function Docs() {
  const pack = useAddresses();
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
          <div>Factory <code className="num">{pack.factory}</code></div>
          <div>Faucet <code className="num">{pack.faucet ?? "—"}</code></div>
          <div>MockDex <code className="num">{DEX_ADDRESS}</code></div>
          <div>HaulZapper <code className="num">{pack.zapper}</code></div>
          <div>Circle USDC <code className="num">{pack.usdc}</code></div>
        </dl>
        <table className="token-table">
          <thead className="text-left text-[var(--muted-foreground)]">
            <tr>
              <th>Symbol</th>
              <th>Official name</th>
              <th>Sepolia mock</th>
              <th>Mainnet B20</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_LIST.map((m) => (
              <tr key={m.symbol}>
                <td data-label="Symbol" className="font-medium">{m.symbol}</td>
                <td data-label="Official name" className="token-table-name">{m.name}</td>
                <td data-label="Sepolia mock" className="num">
                  {"sepolia" in m && m.sepolia ? (
                    <a
                      className="text-[var(--accent-fg)] hover:underline"
                      href={`${EXPLORER}/address/${m.sepolia}`}
                      title={m.sepolia}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {shortAddr(m.sepolia)}
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td data-label="Mainnet B20" className="num">
                  <a
                    className="text-[var(--accent-fg)] hover:underline"
                    href={`${MAINNET_EXPLORER}/address/${m.mainnet}`}
                    title={m.mainnet}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {shortAddr(m.mainnet)}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </article>
  );
}
