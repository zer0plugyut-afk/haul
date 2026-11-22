# Feedback to implement after credit reset

Do not start these items until credits reset (about two days from 22 November 2026). They are written down so the work is explicit, technical, and ready to pick up.

## 1. Be explicit about how Haul works on Base mainnet

Today, judges can miss the distinction between the Sepolia demo and a mainnet deployment. Spell this out in the product, the README, and the next demo.

**Testnet (what is live now, Base Sepolia)**

1. The buyer approves Circle USDC to `HaulZapper`.
2. `HaulZapper.mintWithUsdc` pulls USDC, then calls `MockDex` to buy each mock B20 stock at the last Coinbase / Chainlink (or Yahoo) reference price, with `maxUsdc` slippage and a deadline.
3. The zapper holds those component tokens, calls `Haul.mint`, and forwards the haul tokens to the buyer (creator and platform fees are taken in haul tokens on mint).
4. Redeem is always in-kind: burn haul tokens, receive the underlying mock stocks pro rata. Redeem is never paused and never pays USDC.

**Mainnet (what we will plug in; do not deploy from this repo until that work is done)**

The vault, mint, fees, and redeem stay the same. The only swap leg that changes is “USDC → each component stock token.”

On Base mainnet, those components are official Coinbase B20 tokenized stocks, and USDC is native USDC `0x833589fCD6eDb6E08f4c7C32D2913A12F3EF7c97`. There is no MockDex. In its place, the zapper (or a thin router adapter the zapper calls) should swap USDC into each component through **Aerodrome** — using Aerodrome’s router contract and/or its routing API — with explicit slippage limits.

### Step-by-step mainnet flow

1. **Approve USDC.** The buyer approves mainnet USDC to the zapper (or permit, if we add it) for `maxUsdc`.
2. **Route each leg through Aerodrome.** For each haul component, the zapper requests an Aerodrome route (USDC → that B20). Routes may be direct or multi-hop, as Aerodrome’s router/API returns.
3. **Swap with slippage and a deadline.** Each swap is executed on Aerodrome’s router with a minimum amount out derived from the quote and a slippage cap (and a transaction deadline, as we already do on testnet). If any leg would exceed slippage or miss the deadline, the whole zap reverts. No partial mint.
4. **Mint the haul.** The zapper now holds the required component balances, calls `Haul.mint`, and the vault pulls those tokens 1:1 against the haul shares.
5. **Take fees.** Creator fee (0–1%, frozen at publish) and the 0.25% platform fee are taken in haul tokens on mint, same as testnet.
6. **Redeem stays in-kind.** Burning haul tokens always returns the underlying B20s pro rata. There is no USDC redeem path, on testnet or mainnet. Minting may be paused; redeem is never paused.

### How the Aerodrome swap will be implemented

- **Interface.** Keep the zapper’s external API (`quoteMint` / `mintWithUsdc(haul, amount, maxUsdc, deadline)`). Replace the MockDex call site with an `IAerodromeRouter` (or a small adapter) so the rest of HaulFactory / Haul does not change.
- **Routing.** Use Aerodrome’s official router contract and, if helpful, their routing API to choose hops. Quote on-chain or via the API, then execute the same route in the zap.
- **Slippage.** `maxUsdc` remains the global cap. Per-leg `amountOutMin` is computed from the quote and a configured slippage bps. Deadline stays a parameter of `mintWithUsdc`.
- **What changes from MockDex.** MockDex is a testnet price-oracle shop: one pool, last official NAV, no real AMM. Aerodrome is a live Base AMM: real USDC, real B20 liquidity, real price impact, and router-driven routes. Icons, names, and display NAVs can still come from Coinbase’s tokenized-stocks API; execution price on mainnet is the Aerodrome fill, not the mock.

## 2. README: add a “How it works on mainnet” section

Add a dedicated section (not a one-line aside) that:

- Contrasts Sepolia (HaulZapper + MockDex + Circle test USDC) with mainnet (HaulZapper + Aerodrome + native USDC).
- Walks through the six steps above.
- Names the Aerodrome router/API approach, slippage, and deadline.
- States clearly that redeem is in-kind in both environments, and that this repository’s live deployment is Sepolia-only until the Aerodrome adapter is implemented and reviewed.

## 3. Landing page and site copy

Aerodrome and the mainnet flow should be visible in the landing page, docs, and buy-panel copy — not only in the “Circle USDC on Base Sepolia” swap box. Judges should see, without opening that panel, that a mainnet Haul would approve USDC, swap each leg through Aerodrome with slippage, mint, take fees, and redeem in-kind.

Do this after the landing-page visual revamp that is shipping now. The current revamp should keep existing section content; this item is the later copy/technical pass.

## 4. New demo video

Record a new 1080p demo after credits reset. The voiceover must explain the mainnet flow and the Aerodrome plug-in clearly enough that a judge gets it immediately:

- On Sepolia we buy with USDC through a MockDex so the flow can be tried.
- On mainnet the same zapper would plug in Aerodrome (router contract or API) in place of the MockDex.
- Walk the steps: approve USDC, swap each stock token through Aerodrome with slippage limits, mint the haul, fees on mint, redeem in-kind.
- Do not say only “swap.” Name Aerodrome and the plug-in.

Reuse the existing Signal Desk / Haul demo pipeline (`en-US-AndrewNeural`, page-only 1080p, natural pace).
