import { Bot, KeyRound, ShieldCheck, SlidersHorizontal } from "kubai-icons-react";

export function Agent() {
  return (
    <article className="mx-auto max-w-2xl space-y-8">
      <div>
        <p className="label">Coming soon</p>
        <h1 className="display mt-2 text-5xl">Agent mode</h1>
        <p className="mt-4 text-lg leading-relaxed text-[var(--muted-foreground)]">
          A planned way for an agent to act on Haul for you, on Base, inside limits you set. Nothing here is live. There
          is no agent key, no MCP endpoint, and no agent contracts in this deployment.
        </p>
      </div>

      <section className="card card-pad space-y-4">
        <div className="icon-well">
          <Bot size={26} variant="color" color="#0052FF" trigger="none" />
        </div>
        <h2 className="text-xl font-semibold tracking-tight">What it would do</h2>
        <p className="leading-relaxed text-[var(--muted-foreground)]">
          You would grant an agent a separate key and a written allowance. Inside that allowance it could draft or publish
          a haul, mint (buy) existing hauls with USDC or the underlying tokens, and change <em>your</em> mix of haul
          tokens — redeem one and mint another — so your portfolio can be rebalanced. It would not be able to rewrite a
          haul that is already live: today’s contracts freeze the component list and units at publish, and redeem stays
          in-kind.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">How the key would be created</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card card-pad space-y-3">
            <div className="icon-well">
              <KeyRound size={22} variant="color" color="#0052FF" trigger="none" />
            </div>
            <h3 className="font-medium tracking-tight">MPC or a threshold signer</h3>
            <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
              One option is to derive an agent key with a multi-party or threshold scheme so no single party, including
              Haul, holds the full private key. You would approve the policy; shares would live with the signer set you
              choose. If we cannot ship that securely, we will not pretend we have.
            </p>
          </div>
          <div className="card card-pad space-y-3">
            <div className="icon-well">
              <ShieldCheck size={22} variant="color" color="#0052FF" trigger="none" />
            </div>
            <h3 className="font-medium tracking-tight">A smart-wallet session key</h3>
            <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
              The other option is a session or scoped key on a Base smart wallet you already control. You issue it, you
              cap what it can spend and which contracts it may call, and you can revoke it from your wallet. Your main
              key stays yours.
            </p>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
          In either case the agent key would be separate from your wallet. Haul would not custody funds, and a later
          design pass will pick one of these paths (or a close variant) only after it can be reviewed.
        </p>
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="icon-well">
            <SlidersHorizontal size={22} variant="color" color="#0052FF" trigger="none" />
          </div>
          <h2 className="text-xl font-semibold tracking-tight">Limits you would set</h2>
        </div>
        <ul className="list-disc space-y-2 pl-5 leading-relaxed text-[var(--muted-foreground)]">
          <li>A spend cap, per transaction and over a day, in USDC or haul tokens.</li>
          <li>Which actions are allowed: create, mint, redeem, or none of those.</li>
          <li>Which existing hauls it may touch, or a rule such as “only hauls I created.”</li>
          <li>An expiry, and the right to revoke the key at any time. A revoked key should fail on the next request.</li>
        </ul>
        <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
          Until those controls and a reviewed key design exist, agent mode stays off. This page is a plan, not a promise
          of dates, custody, or performance.
        </p>
      </section>

      <button type="button" className="btn btn-primary" disabled>
        Enable agent mode · coming soon
      </button>
    </article>
  );
}
