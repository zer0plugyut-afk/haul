# Haul

**Pack it. Hold it. Your keys.**

Creator-made indexes of Coinbase tokenized stocks on Base. Pick two to six official B20s, set the weights, and mint a **haul** — an ERC-20 basket that is fully backed by the underlying tokens locked in its own vault. Anyone can mint into an existing haul. Redeeming burns your haul tokens and returns your share of every stock, in-kind, to your wallet. There is no house and no pooled bets.

Built for Base’s [Stocks Maxxing](https://www.base.org/stocksmaxxing) contest (Track 3: Programmable Stock Markets).

> Historical numbers are not forecasts. Tokenized stocks give price exposure only. The product is not available to US persons or restricted regions. These contracts are a testnet demo, not an audit, and they are not deployed on mainnet.

## Screenshots

The landing hero — the bag rises beside the headline as official B20s pour in. Move your cursor to stir it.

![Landing](docs/shots/landing.png)

Explore — trending hauls, type and max-fee filters, live cards.

![Explore](docs/shots/explore.png)

Create, step 1 — pick two to six official B20s. Live backtest preview on the right.

![Create · Assets](docs/shots/create-assets.png)

Create, step 2 — name, tagline, thesis, per-asset why, risks, and time horizon, with the same live preview.

![Create · Thesis](docs/shots/create-thesis.png)

Create, step 3 — creator fee (0–1%) and a minimum buy, frozen at publish. Redeem is always free.

![Create · Fee](docs/shots/create-fee.png)

Create, step 4 — review and publish. First buy can be paid in Circle USDC or in the underlying stocks.

![Create · Publish](docs/shots/create-publish.png)

A haul page — holdings, fees, official NAV, thesis, and a historical backtest versus SPY and BTC.

![Haul page](docs/shots/haul-page.png)

Buy with USDC — quote, slippage cap, and a deadline, routed through the testnet MockDex.

![Buy with USDC](docs/shots/buy-usdc.png)

## How it works

1. **Create.** You pick two to six official Coinbase B20 symbols, freeze the weights, write a thesis, and set a creator fee (0–1%, default 0.5%). The factory deploys a new Haul token. Target weights are frozen at creation. Units per haul start from those weights and are updated only when a public rebalance lands.
2. **Mint.** You deposit those exact component amounts (ceiling-rounded) and receive newly minted haul tokens. A creator fee and a 0.25% platform fee are paid in those newly minted tokens; you receive the rest. The vault stays fully backed. On Sepolia you can also pay with official Circle USDC: the zapper buys the components from a MockDex, mints, and sends you the haul tokens.
3. **Value.** The on-chain value of a haul is the vault: the component tokens it holds. Display prices come from Coinbase’s tokenized-stocks NAV (and Chainlink total-return feeds where they exist). When the official NAV is unpublished — a weekend or holiday — the UI falls back to a Yahoo last close and flags the feed as stale. Coinbase B20s expose a `multiplier` that already folds dividends and corporate actions into that official NAV, so a haul’s displayed value moves with the issuer’s total-return figure without a separate on-chain rebate. Historical backtests in the app use daily closes and currently ignore dividends and fees.
4. **Redeem.** You burn haul tokens and receive your pro-rata (floor-rounded) share of every underlying stock, back in your wallet. Redeem is free, always in-kind, and **cannot be paused**.

Minting can be paused globally or per haul (for example when the official NAV is stale). A pause also blocks USDC buys. Redeem always works. Neither the factory nor its owner can withdraw component inventory.


## Auto-rebalance

Each haul stores frozen **target weights** and a drift band (default 5%). As component prices move, live weights can drift. Once the largest gap versus target exceeds the band, **anyone** may call `rebalance()`. On Sepolia the vault sells overweight names and buys underweight names through MockDex, with a 1% slippage cap, then writes the new units-per-haul so mint and redeem stay fully backed. The caller is paid a 0.10% USDC keeper reward from the sell proceeds. Nested components are not supported. On mainnet the same path would route through Aerodrome or Uniswap.

## Live value

A haul's on-chain value is the vault: the component tokens it holds. The haul page shows **NAV per token** from those holdings at official Coinbase (or stale Yahoo) prices, next to the **MockDex mint price** — what it currently costs to buy one haul token in Circle USDC on Sepolia — and the premium or discount between them. Each haul also has a historical backtest at its target weights, using the same `/api/backtest` path as the landing hero.

## Creator leaderboard

The app publishes a public **Creators** page that ranks haul creators by the backtested performance of their hauls, then by estimated creator fees earned on minted supply (valued at current NAV). Each creator has a simple public page with their hauls, fees, and performance.

## Hauls as collateral

Every haul is a standard ERC-20, so it can be listed as collateral on Morpho. This demo does that live on Base Sepolia against the canonical Morpho Blue deployment: an isolated market with Circle USDC as the loan token, the EVEN haul as collateral, a HaulNavOracle that prices the haul from its MockDex NAV, Morpho’s AdaptiveCurve IRM, and a 77% LLTV. The app’s Collateral page reads the live market (supplied, borrowed, LTV, health) and lets a connected wallet deposit EVEN and borrow USDC. On mainnet the same pattern would use a production NAV oracle; this market is a testnet prototype only.


```mermaid
flowchart LR
  subgraph Off-chain
    App[Haul app]
    API[Coinbase B20 NAV<br/>and history]
  end
  subgraph "Base Sepolia"
    Factory[HaulFactory]
    Haul[Haul vault + ERC-20]
    Zapper[HaulZapper]
    Dex[MockDex]
    USDC[Circle USDC]
  end
  User -->|create 2–6 B20s, weights, fee| App
  App -->|display prices| API
  App -->|createHaul| Factory
  Factory -->|deploys frozen mix| Haul
  User -->|"mint with stocks"| Haul
  User -->|USDC + maxUsdc + deadline| Zapper
  Zapper -->|pull USDC| USDC
  Zapper -->|buy components| Dex
  Zapper -->|mint, then send haul tokens| Haul
  Haul -->|haul tokens minus fees| User
  User -->|"redeem — never paused"| Haul
  Haul -->|pro-rata stocks| User
```

## How it works on mainnet

This repository’s live deployment is **Base Sepolia only**. We are not deploying Haul to Base mainnet from this repo until the Aerodrome adapter below is implemented and reviewed. The section exists so a judge can see exactly what changes, and what does not.

**Testnet (what is live now).** Buy-with-USDC goes through `HaulZapper` and a `MockDex`. The buyer approves official Circle USDC on Base Sepolia (`0x036CbD53842c5426634e7929541eC2318f3dCF7e`) to the zapper. `mintWithUsdc(haul, amount, maxUsdc, deadline)` pulls USDC, buys each mock B20 from the MockDex at the last official reference price, mints the haul, and sends the tokens on (fees in haul tokens on mint). Redeem is in-kind.

**Mainnet (what we will plug in).** The vault, mint, fees, and redeem stay the same. The only swap leg that changes is “USDC → each component stock token.” On Base mainnet those components are official Coinbase B20s, and USDC is native USDC `0x833589fCD6eDb6E08f4c7C32D2913A12F3EF7c97`. There is no MockDex. In its place, the zapper (or a thin router adapter it calls) swaps USDC into each component through **Aerodrome** — its router contract and/or its routing API — with explicit slippage limits.

### Step-by-step mainnet flow

1. **Approve USDC.** The buyer approves mainnet USDC to the zapper (or permit, if we add it) for `maxUsdc`.
2. **Route each leg through Aerodrome.** For each haul component, the zapper requests an Aerodrome route (USDC → that B20). Routes may be direct or multi-hop, as Aerodrome’s router or API returns.
3. **Swap with slippage and a deadline.** Each swap is executed on Aerodrome’s router with a minimum amount out derived from the quote and a slippage cap, plus the same transaction deadline we already use on testnet. If any leg would exceed slippage or miss the deadline, the whole zap reverts. No partial mint.
4. **Mint the haul.** The zapper now holds the required component balances, calls `Haul.mint`, and the vault pulls those tokens 1:1 against the haul shares.
5. **Take fees.** Creator fee (0–1%, frozen at publish) and the 0.25% platform fee are taken in haul tokens on mint, same as testnet.
6. **Redeem stays in-kind.** Burning haul tokens always returns the underlying B20s pro rata. There is no USDC redeem path, on testnet or mainnet. Minting may be paused; redeem is never paused.

### How the Aerodrome swap will be implemented

- **Contract / interface.** Keep the zapper’s external API (`quoteMint` / `mintWithUsdc(haul, amount, maxUsdc, deadline)`). Replace the MockDex call site with an `IAerodromeRouter` (or a small adapter) so `HaulFactory` and `Haul` do not change.
- **Routing.** Use Aerodrome’s official router contract and, if helpful, their routing API to choose hops. Quote on-chain or via the API, then execute the same route in the zap.
- **Slippage.** `maxUsdc` remains the global cap. Per-leg `amountOutMin` is computed from the quote and a configured slippage bps. Deadline stays a parameter of `mintWithUsdc`.
- **What changes from the MockDex.** MockDex is a testnet price-oracle shop: one pool, last official NAV, no real AMM. Aerodrome is a live Base AMM: real USDC, real B20 liquidity, real price impact, and router-driven routes. Icons, names, and display NAVs can still come from Coinbase’s tokenized-stocks API; the execution price on mainnet is the Aerodrome fill, not the mock.

## Features

- Build-your-own index of 2–6 official Coinbase B20 tokenized stocks, with frozen weights.
- Fully-backed ERC-20 haul tokens. Anyone can mint into an existing haul.
- In-kind redeem, always available, never charged a fee.
- Creator fee 0–1% (default 0.5%) and a 0.25% platform fee, both paid in newly minted haul tokens on buys only.
- Four-step create wizard: Assets, Thesis, Fee, Publish, with a live 1Y / 3Y / 5Y backtest versus SPY and BTC.
- Off-chain thesis, per-asset “why,” and risks, shown on the haul page.
- Explore with Trending / Top performers / Most held / New, plus type and max-fee filters.
- Testnet faucet (10 of each mock per 24 hours) and buy-with-USDC via official Circle USDC on Base Sepolia.
- Friendly mapped transaction errors instead of raw viem dumps.
- Hardened contracts: pauser role, allowlist, fee caps, ReentrancyGuard, SafeERC20, slippage and deadline on the zapper, rescue that cannot touch component tokens.

## Why B20s on Base

Coinbase tokenized stocks (B20s) are the official, onchain form of these names on Base. Icons, names, and NAVs in the app come from Coinbase’s tokenized-stocks API, and each Sepolia mock is mapped to its real Base mainnet B20 address so the UI always shows the official metadata. Haul is a programmable wrapper around that list: you compose a basket, the vault holds the tokens, and you keep the keys.

This deployment stays on **Base Sepolia**. Mocks stand in for the twenty liquid B20s used in the demo. They are not issuer-backed securities. A mainnet zap would replace the MockDex with Aerodrome (router contract or API) and native USDC; the vault, fees, and in-kind redeem stay the same. See [How it works on mainnet](#how-it-works-on-mainnet). We are not deploying to mainnet from this repository until that adapter is implemented and reviewed.

## Contracts (Base Sepolia)

Network: Base Sepolia (chain ID 84532). Hardened factory and zapper, with demo hauls re-seeded, 21 November 2026, ~19:46 UTC. Deployer: [`0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad`](https://sepolia.basescan.org/address/0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad).

| Contract | Address |
| --- | --- |
| HaulFactory (hardened) | [`0x38963E580172ddC7DDb94C8185E7a5E23c32AD11`](https://sepolia.basescan.org/address/0x38963E580172ddC7DDb94C8185E7a5E23c32AD11) |
| HaulZapper (hardened) | [`0x6c984A9bA334597ed2971728968eeC802D1351f5`](https://sepolia.basescan.org/address/0x6c984A9bA334597ed2971728968eeC802D1351f5) |
| Faucet | [`0x5838c70C76Aa7b8075C3b81F53881458dF354Fd9`](https://sepolia.basescan.org/address/0x5838c70C76Aa7b8075C3b81F53881458dF354Fd9) |
| MockDex | [`0x86adc56b9642e0c0830A8266E6F862A557246F29`](https://sepolia.basescan.org/address/0x86adc56b9642e0c0830A8266E6F862A557246F29) |
| Circle USDC (official, 6 decimals) | [`0x036CbD53842c5426634e7929541eC2318f3dCF7e`](https://sepolia.basescan.org/token/0x036CbD53842c5426634e7929541eC2318f3dCF7e) |

The previous factory `0x28EF9A3C26e3d16B3047b84e9EA7d3a6e83389f5` and zapper `0x6AadD7661Da52F41BA29bEB8904B753B467eE54a` are superseded. The app points at the hardened deployments above.

### Demo hauls

| Haul | Address | Mix | Fee / horizon |
| --- | --- | --- | --- |
| Mag 5 (`MAG5`) | [`0x61bA54FdEFb30F072776E70d23320cd07E3680c8`](https://sepolia.basescan.org/address/0x61bA54FdEFb30F072776E70d23320cd07E3680c8) | 25% NVDAc, 25% AAPLc, 20% MSFTc, 20% GOOGLc, 10% TSLAc | 0.5% · 3Y |
| AI Picks & Shovels (`SHOVEL`) | [`0x736ab4503Bf149a713422a238f0dDD33F2bd16b2`](https://sepolia.basescan.org/address/0x736ab4503Bf149a713422a238f0dDD33F2bd16b2) | 30% NVDAc, 20% AMDc, 15% AVGOc, 15% PLTRc, 10% CRWDc, 10% MSFTc | 0.5% · 5Y |
| Big Tech (`BIGTECH`) | [`0x686e0eCbd745f329e7fba959cE44A87CD268d302`](https://sepolia.basescan.org/address/0x686e0eCbd745f329e7fba959cE44A87CD268d302) | 20% AAPLc, 20% MSFTc, 15% GOOGLc, 15% AMZNc, 15% METAc, 15% NFLXc | 0.25% · 5Y |
| EV & Energy (`WATTS`) | [`0x26FA3D7c2bFAf7B2E80f7E05703D705F4A155AD9`](https://sepolia.basescan.org/address/0x26FA3D7c2bFAf7B2E80f7E05703D705F4A155AD9) | 40% TSLAc, 30% XOMc, 15% AVGOc, 15% AMDc | 0.75% · 3Y |
| Crypto Rails (`RAILS`) | [`0x6F853512b89CFFbDa725783Cb90D11400aeB8999`](https://sepolia.basescan.org/address/0x6F853512b89CFFbDa725783Cb90D11400aeB8999) | 35% MSTRc, 25% CRCLc, 25% HOODc, 15% SOFIc | 0.5% · 3Y |
| Semis (`SEMIS`) | [`0xc06A7057CbdEf29Efa8E0dFe68059AdCca35ed34`](https://sepolia.basescan.org/address/0xc06A7057CbdEf29Efa8E0dFe68059AdCca35ed34) | 30% NVDAc, 25% AMDc, 20% AVGOc, 15% INTCc, 10% ORCLc | 0% · 5Y |

Twenty mock stocks (official symbols, 8 decimals, mapped to mainnet B20s) are listed in [`deployments/base-sepolia.md`](deployments/base-sepolia.md).

HaulFactory and HaulZapper are verified on Sourcify (exact match) for Base Sepolia. Individual Haul instances share the same source in this repository.

## Architecture

- **Contracts:** Solidity 0.8.24, Foundry (`via_ir`, optimizer 200). `HaulFactory` deploys `Haul` vaults. `HaulZapper` + `MockDex` handle testnet USDC buys. `Faucet` drips mocks.
- **App:** Vite, React 19, TypeScript, Tailwind 4, wagmi / viem, RainbowKit, TanStack Query, React Router, Framer Motion, Kubai Icons. An Express server serves the built UI, Coinbase / history proxies, and first-write-wins thesis JSON under `/api/meta/:address`.
- **Chains:** Transactions on Base Sepolia (84532) against the mocks. Display prices and icons from mainnet B20 metadata.
- **Hosting:** The app runs on Railway.

## Run it locally

```bash
cd app && npm install && npm run dev
```

The UI talks to the already-deployed Base Sepolia contracts. You need a Base Sepolia wallet; use the in-app faucet for mock stocks. Do not point this repo at mainnet.

Contracts:

```bash
forge test
```

## Safety and eligibility

- Not available to US persons or people in restricted regions. The app asks you to confirm this before you use it.
- Historical backtests and live NAVs are reference values, not forecasts and not an execution quote.
- Tokenized stocks give price exposure only; they are not the listed equity.
- Sepolia mocks are test stand-ins, not issuer-backed securities. Do not send mainnet funds to these addresses.
- Thesis text is stored off-chain and is not enforced by the contracts.

## Security

Full notes are in [`SECURITY.md`](SECURITY.md). Short version:

- Fully-backed vault; no admin withdrawal of component tokens. `rescue` can only move *non-component* tokens sent here by mistake.
- Owner and a dedicated **pauser** can pause minting globally or per haul. Redeem cannot be paused.
- Create is allowlisted and validated (2–6 unique tokens, fee caps, metadata length caps, horizon in `{0, 1, 3, 5}`).
- `ReentrancyGuard` on `mint`, `redeem`, and `mintWithUsdc`. `SafeERC20` for every transfer and approval.
- Zapper buys require a known haul, a fresh deadline, and `paid <= maxUsdc`. The zapper owner cannot rescue USDC.
- Tests: 24 Foundry tests passed, 0 failed (23 unit/fuzz + the invariant suite). The three invariants held across 256 runs and 128,000 calls with 0 reverts — backing covers supply, holder balances sum to `totalSupply`, and the vault stays solvent while minting is globally paused.
- Slither 0.11.3: 13 findings, **none High** (2 Medium, 8 Low, 2 Optimization, 1 Informational). The Mediums are an uninitialized-local false positive on a fully assigned `Haul.Init`, and an unused `MockDex.buy` return already bounded by the quote and `maxUsdc`. Accepted for this testnet demo. Raw report: [`docs/slither-report.txt`](docs/slither-report.txt).
- These contracts are **not audited**. No bug bounty, no mainnet deploy from this repository.

If you find a vulnerability, contact the maintainer via [X @hack_sometimes](https://x.com/hack_sometimes) rather than opening a public issue.

## Links

- X: [@hack_sometimes](https://x.com/hack_sometimes)
- Contest: [Stocks Maxxing](https://www.base.org/stocksmaxxing) · [#StocksMaxxing](https://x.com/search?q=%23StocksMaxxing)
- Base: [@buildonbase](https://x.com/buildonbase)
- Security: [SECURITY.md](SECURITY.md)
