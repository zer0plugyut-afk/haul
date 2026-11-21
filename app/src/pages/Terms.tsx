export function Terms() {
  return (
    <article className="mx-auto max-w-2xl space-y-5">
      <p className="label">Terms</p>
      <h1 className="display text-5xl">Terms of use</h1>
      <p className="leading-relaxed text-[var(--muted-foreground)]">
        Haul is a software interface and a set of smart contracts. It is provided as-is, without warranty of any kind. By
        using it you agree that you are not a US person, that you are in a jurisdiction where this interface is lawful, and
        that you understand tokenized stocks and crypto-asset risk.
      </p>
      <p className="leading-relaxed text-[var(--muted-foreground)]">
        Nothing on this site is an offer, solicitation, or recommendation to buy or sell any security or token. Historical
        charts are illustrations only. The contracts do not take custody beyond the tokens you voluntarily deposit to mint,
        and they return those components when you redeem.
      </p>
      <p className="leading-relaxed text-[var(--muted-foreground)]">
        If any part of these terms is held unenforceable, the rest still applies. If you do not agree, do not use Haul.
      </p>
    </article>
  );
}
