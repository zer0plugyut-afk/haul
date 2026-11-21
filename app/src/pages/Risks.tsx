export function Risks() {
  return (
    <article className="mx-auto max-w-2xl space-y-5">
      <p className="label">Risks</p>
      <h1 className="display text-5xl">What can go wrong</h1>
      <ul className="list-disc space-y-3 pl-5 leading-relaxed text-[var(--muted-foreground)]">
        <li>Tokenized stocks can lose value. A haul will lose value with them. Past backtests are not a forecast.</li>
        <li>Official NAVs can freeze overnight, on weekends and on holidays. The live token price can still move.</li>
        <li>These products are not available to US persons or restricted regions. You are responsible for your own eligibility.</li>
        <li>Testnet mocks are not real securities. A later mainnet deployment will use Coinbase B20 tokens and will need its own review.</li>
        <li>Smart contracts can contain bugs. There is no admin key that can steal the vault, but you can still lose funds to errors, chain risk, or a compromised wallet.</li>
        <li>Fees on buys reduce the haul tokens you receive. Liquidity for the underlying tokens can be thin.</li>
        <li>This is not investment advice, and Haul is not a broker, exchange, or custodian of your stocks after redeem.</li>
      </ul>
    </article>
  );
}
