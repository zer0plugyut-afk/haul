# Haul

**Pack it. Hold it. Your keys.**

Creator-made indexes of Coinbase tokenized stocks on Base. Pick two to six official B20s, set the weights, and mint a **haul** — an ERC-20 basket that is fully backed by the underlying tokens locked in its own vault. Anyone can mint into an existing haul. Redeeming burns your haul tokens and returns your share of every stock, in-kind, to your wallet. There is no house and no pooled bets. If live weights drift past a 5% band, anyone can call `rebalance()` and the caller is paid a 0.10% USDC keeper reward. A haul is a standard ERC-20, so it can be used as Morpho collateral to borrow USDC.

Built for Base’s [Stocks Maxxing](https://www.base.org/stocksmaxxing) contest (Track 3: Programmable Stock Markets).

> Historical numbers are not forecasts. Tokenized stocks give price exposure only. The product is not available to US persons or restricted regions. These contracts are unaudited. A small Base mainnet deployment exists alongside the Base Sepolia demo.

## Screenshots

The landing hero — the bag rises beside the headline as official B20s pour in. Move your cursor to stir it.

![Landing](docs/shots/landing.png)

Create, step 1 — pick two to six official B20s. Live backtest preview on the right.

![Create · Assets](docs/shots/create-assets.png)

Collateral — the live EVEN/USDC Morpho Blue market on Base Sepolia.

![Collateral](docs/shots/collateral.png)

## How it works

1. **Create.** You pick two to six official Coinbase B20 symbols, freeze the weights, write a thesis, and set a creator fee (0–1%, default 0.5%). The factory deploys a new Haul token. Target weights are frozen at creation. Units per haul start from those weights and are updated only when a public rebalance lands.
2. **Mint.** You deposit those exact component amounts (ceiling-rounded) and receive newly minted haul tokens. A creator fee and a 0.25% platform fee are paid in those newly minted tokens; you receive the rest. The vault stays fully backed. On Sepolia you can also pay with official Circle USDC: the zapper buys the components from a MockDex, mints, and sends you the haul tokens.
3. **Value.** The on-chain value of a haul is the vault: the component tokens it holds. Display prices come from Coinbase’s tokenized-stocks NAV (and Chainlink total-return feeds where they exist). When the official NAV is unpublished — a weekend or holiday — the UI falls back to a Yahoo last close and flags the feed as stale. Coinbase B20s expose a `multiplier` that already folds dividends and corporate actions into that official NAV, so a haul’s displayed value moves with the issuer’s total-return figure without a separate on-chain rebate. Historical backtests in the app use daily closes and currently ignore dividends and fees.
4. **Redeem.** You burn haul tokens and receive your pro-rata (floor-rounded) share of every underlying stock, back in your wallet. Redeem is free, always in-kind, and **cannot be paused**.

Minting can be paused globally or per haul (for example when the official NAV is stale). A pause also blocks USDC buys. Redeem always works. Neither the factory nor its owner can withdraw component inventory.

Sign-in on the Sepolia demo offers “Continue with Base” (disabled: Base Account is mainnet-only) and “Other wallets,” which opens RainbowKit, including MetaMask. The haul’s thesis is stored off-chain the first time it is saved.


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

## Policy enforcement

Minting through the zapper requires a short-lived EIP-712 approval signed by the app after a region check. Vault mint and redeem, and zapper buys, also check each component's B20 transfer policies (sender, receiver, and executor) against Base's Policy Registry precompile and fail closed when the registry is present.

## Addresses

Sepolia factory, zapper, faucet, mocks, EVEN, and the Morpho market are listed in [`deployments/base-sepolia.md`](deployments/base-sepolia.md). Mainnet factory, zapper, Aerodrome adapter, and the six seeded hauls are listed in [`deployments/base-mainnet.md`](deployments/base-mainnet.md). The in-app network switch selects which set to use.

## How it works on mainnet

The same vault, fees, and in-kind redeem run on both networks. Testnet buys use MockDex. Mainnet buys use the Aerodrome Slipstream adapter. A small mainnet deployment is live; it is unaudited.

**Testnet (what is live now).** Buy-with-USDC goes through `HaulZapper` and a `MockDex`. The buyer approves official Circle USDC on Base Sepolia (`0x036CbD53842c5426634e7929541eC2318f3dCF7e`) to the zapper. `mintWithUsdc(haul, amount, maxUsdc, deadline, approval)` pulls USDC, buys each mock B20 from the MockDex at the last official reference price, mints the haul, and sends the tokens on (fees in haul tokens on mint). Redeem is in-kind.

**Mainnet (what is live).** Official Coinbase B20s and native USDC `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`. The zapper buys each component through an Aerodrome Slipstream adapter with a slippage cap. Mint still requires a short-lived EIP-712 approval, and transfers still check B20 sender/receiver/executor policies. Minimum buy on the seeded hauls is 0.5 haul tokens (~0.5 USDC).

### Step-by-step mainnet flow

1. **Approve USDC.** The buyer approves mainnet USDC to the zapper (or permit, if we add it) for `maxUsdc`.
2. **Route each leg through Aerodrome.** For each haul component, the zapper requests an Aerodrome route (USDC → that B20). Routes may be direct or multi-hop, as Aerodrome’s router or API returns.
3. **Swap with slippage and a deadline.** Each swap is executed on Aerodrome’s router with a minimum amount out derived from the quote and a slippage cap, plus the same transaction deadline we already use on testnet. If any leg would exceed slippage or miss the deadline, the whole zap reverts. No partial mint.
4. **Mint the haul.** The zapper now holds the required component balances, calls `Haul.mint`, and the vault pulls those tokens 1:1 against the haul shares.
5. **Take fees.** Creator fee (0–1%, frozen at publish) and the 0.25% platform fee are taken in haul tokens on mint, same as testnet.
6. **Redeem stays in-kind.** Burning haul tokens always returns the underlying B20s pro rata. There is no USDC redeem path, on testnet or mainnet. Minting may be paused; redeem is never paused.

### How the Aerodrome swap will be implemented

- **Contract / interface.** Keep the zapper’s external API (`quoteMint` / `mintWithUsdc(haul, amount, maxUsdc, deadline, approval)`). Replace the MockDex call site with an `IAerodromeRouter` (or a small adapter) so `HaulFactory` and `Haul` do not change.
- **Routing.** Use Aerodrome’s official router contract and, if helpful, their routing API to choose hops. Quote on-chain or via the API, then execute the same route in the zap.
- **Slippage.** `maxUsdc` remains the global cap. Per-leg `amountOutMin` is computed from the quote and a configured slippage bps. Deadline stays a parameter of `mintWithUsdc`.
- **What changes from the MockDex.** MockDex is a testnet price-oracle shop: one pool, last official NAV, no real AMM. Aerodrome is a live Base AMM: real USDC, real B20 liquidity, real price impact, and router-driven routes. Icons, names, and display NAVs can still come from Coinbase’s tokenized-stocks API; the execution price on mainnet is the Aerodrome fill, not the mock.

## Features

- Build-your-own index of 2–6 official Coinbase B20 tokenized stocks, with frozen **target weights** and a 5% drift band.
- Fully-backed ERC-20 haul tokens. Anyone can mint into an existing haul.
- In-kind redeem, always available, never charged a fee.
- Creator fee 0–1% (default 0.5%) and a 0.25% platform fee, both paid in newly minted haul tokens on buys only.
- Four-step create wizard: Assets, Thesis, Fee, Publish, with a live 1Y / 3Y / 5Y backtest versus SPY and BTC.
- Off-chain thesis, per-asset “why,” and risks, shown on the haul page. First write wins; on Railway these files live on a volume (`DATA_DIR=/data`) so a redeploy does not wipe them.
- Public auto-rebalance: when live weights drift past the 5% band, anyone can call `rebalance()` through MockDex (1% slippage cap). The caller is paid a 0.10% USDC keeper reward.
- Live NAV per token versus the MockDex mint price, plus a target-weight backtest (same `/api/backtest` as the landing hero). The stale-NAV banner only flags Chainlink-priced components.
- Creator leaderboard (`/creators`) ranked by backtested performance and estimated mint fees, with a public page per creator.
- Morpho Blue collateral on Base Sepolia: EVEN/USDC isolated market (77% LLTV, AdaptiveCurve IRM, `HaulNavOracle`). Deposit EVEN and borrow official Circle USDC on `/collateral`.
- Sign-in: “Continue with Base” is disabled on Sepolia (Base Account is mainnet-only). “Other wallets” opens RainbowKit, including MetaMask.
- Agent mode page at `/agent` (Coming soon). Reviewer docs: [AGENTS.md](AGENTS.md) and [llms.txt](llms.txt) (also served at `/llms.txt`).
- Explore with Trending / Top performers / Most held / New, plus type and max-fee filters.
- Testnet faucet (10 of each mock per 24 hours) and buy-with-USDC via official Circle USDC on Base Sepolia.
- Friendly mapped transaction errors instead of raw viem dumps.
- Hardened contracts: pauser role, allowlist, fee caps, ReentrancyGuard, SafeERC20, slippage and deadline on the zapper, rescue that cannot touch component tokens.

## Why B20s on Base

Coinbase tokenized stocks (B20s) are the official, onchain form of these names on Base. Icons, names, and NAVs in the app come from Coinbase’s tokenized-stocks API, and each Sepolia mock is mapped to its real Base mainnet B20 address so the UI always shows the official metadata. Haul is a programmable wrapper around that list: you compose a basket, the vault holds the tokens, and you keep the keys.

The Sepolia demo uses mock B20s (not issuer-backed securities) and MockDex. The small mainnet deployment uses official B20s, native USDC, and Aerodrome. Vault, fees, and in-kind redeem stay the same. See [How it works on mainnet](#how-it-works-on-mainnet) and [`deployments/base-mainnet.md`](deployments/base-mainnet.md).

## Contracts (Base Sepolia)

Network: Base Sepolia (chain ID 84532). Programmable factory, MockDex with sell, zapper, and demo hauls re-seeded 24 November 2026. Deployer: [`0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad`](https://sepolia.basescan.org/address/0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad).

| Contract | Address |
| --- | --- |
| HaulFactory | [`0x8dD17dF45Abb930D5DB39b03760885dA463eA123`](https://sepolia.basescan.org/address/0x8dD17dF45Abb930D5DB39b03760885dA463eA123) |
| HaulDeployer | [`0x2715aBce8359ef733F3AA042e480d120eE187f4A`](https://sepolia.basescan.org/address/0x2715aBce8359ef733F3AA042e480d120eE187f4A) |
| HaulZapper | [`0xf2f4E41F30458C483C4e0fA93843b8801505E394`](https://sepolia.basescan.org/address/0xf2f4E41F30458C483C4e0fA93843b8801505E394) |
| MockDex (buy + sell) | [`0xad6699A7f21a0F554Ef707AdAc45CFb64721F95F`](https://sepolia.basescan.org/address/0xad6699A7f21a0F554Ef707AdAc45CFb64721F95F) |
| Faucet | [`0x0Ed1c9F465bDcF984E09f6fC3d8e98A10842812C`](https://sepolia.basescan.org/address/0x0Ed1c9F465bDcF984E09f6fC3d8e98A10842812C) |
| Circle USDC (official, 6 decimals) | [`0x036CbD53842c5426634e7929541eC2318f3dCF7e`](https://sepolia.basescan.org/token/0x036CbD53842c5426634e7929541eC2318f3dCF7e) |
| HaulNavOracle (EVEN) | [`0xEb2Fa26D167d46EA2b434329031D704C05b74b20`](https://sepolia.basescan.org/address/0xEb2Fa26D167d46EA2b434329031D704C05b74b20) |
| Morpho Blue (canonical) | [`0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb`](https://sepolia.basescan.org/address/0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb) |
| AdaptiveCurve IRM | [`0x46415998764C29aB2a25CbeA6254146D50D22687`](https://sepolia.basescan.org/address/0x46415998764C29aB2a25CbeA6254146D50D22687) |

EVEN/USDC Morpho market id: [`0xc1ffff5e5c20ee73a2fab60b57ba2e8bfa4a69de372fcf2f49de1cf9caa617c0`](https://sepolia.basescan.org/address/0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb) (77% LLTV).

### Demo hauls

| Haul | Address | Mix | Fee / horizon |
| --- | --- | --- | --- |
| Mag 5 (`MAG5`) | [`0x7007dAdb9a32DdfAAFB8522f2C43742c2B25fF76`](https://sepolia.basescan.org/address/0x7007dAdb9a32DdfAAFB8522f2C43742c2B25fF76) | 25% NVDAc, 25% AAPLc, 20% MSFTc, 20% GOOGLc, 10% TSLAc | 0.5% · 3Y |
| AI Picks & Shovels (`SHOVEL`) | [`0xD81D0b1712866885F723CD6b98901255F63c547b`](https://sepolia.basescan.org/address/0xD81D0b1712866885F723CD6b98901255F63c547b) | 30% NVDAc, 20% AMDc, 15% AVGOc, 15% PLTRc, 10% CRWDc, 10% MSFTc | 0.5% · 5Y |
| Big Tech (`BIGTECH`) | [`0x7812f4AbFC2392cDDE40B84078042aFb12Ed2F5e`](https://sepolia.basescan.org/address/0x7812f4AbFC2392cDDE40B84078042aFb12Ed2F5e) | 20% AAPLc, 20% MSFTc, 15% GOOGLc, 15% AMZNc, 15% METAc, 15% NFLXc | 0.25% · 5Y |
| EV & Energy (`WATTS`) | [`0xcc458d82c2AEE3067C80715CA9858EAace45b38A`](https://sepolia.basescan.org/address/0xcc458d82c2AEE3067C80715CA9858EAace45b38A) | 40% TSLAc, 30% XOMc, 15% AVGOc, 15% AMDc | 0.75% · 3Y |
| Crypto Rails (`RAILS`) | [`0xd6a414C5DAd2A65c9b78Ff92d43D81633Fcbbe24`](https://sepolia.basescan.org/address/0xd6a414C5DAd2A65c9b78Ff92d43D81633Fcbbe24) | 35% MSTRc, 25% CRCLc, 25% HOODc, 15% SOFIc | 0.5% · 3Y |
| Semis (`SEMIS`) | [`0xE77E270fcDeE50452f09668E575869ACfb987BCB`](https://sepolia.basescan.org/address/0xE77E270fcDeE50452f09668E575869ACfb987BCB) | 30% NVDAc, 25% AMDc, 20% AVGOc, 15% INTCc, 10% ORCLc | 0% · 5Y |
| Even Split (`EVEN`) | [`0x9851a7dd94dD2cd0B27d075e320D5558Ca273bDF`](https://sepolia.basescan.org/address/0x9851a7dd94dD2cd0B27d075e320D5558Ca273bDF) | 50% NVDAc, 50% AAPLc | 0.5% · 1Y |

Twenty mock stocks (official symbols, 8 decimals, mapped to mainnet B20s) are listed in [`deployments/base-sepolia.md`](deployments/base-sepolia.md).

HaulFactory and HaulZapper are verified on Sourcify (exact match) for Base Sepolia. Individual Haul instances share the same source in this repository.

## Contracts (Base mainnet)

Network: Base (chain ID 8453). Small unaudited deployment, 24 November 2026. Official B20s, native USDC, Aerodrome. Deployer: [`0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad`](https://basescan.org/address/0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad).

| Contract | Address |
| --- | --- |
| AerodromeDex | [`0x54901d4Db5d1f2f97e0A05A99D8cb238354a4780`](https://basescan.org/address/0x54901d4Db5d1f2f97e0A05A99D8cb238354a4780) |
| HaulFactory | [`0xcc37240Cd9f05dFC96d32FAfc03CF933D24C6Cc3`](https://basescan.org/address/0xcc37240Cd9f05dFC96d32FAfc03CF933D24C6Cc3) |
| HaulDeployer | [`0x43eCF49466C59D6D3699cAd2716f951E3D603B10`](https://basescan.org/address/0x43eCF49466C59D6D3699cAd2716f951E3D603B10) |
| HaulZapper | [`0x8869cF717f81c3D42d26ca05A2D70bDFbC78ca1e`](https://basescan.org/address/0x8869cF717f81c3D42d26ca05A2D70bDFbC78ca1e) |
| Circle USDC (official, 6 decimals) | [`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`](https://basescan.org/token/0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913) |
| Even Split (`EVEN`) | [`0x80478A66C9D340B23258233200d60b7C60f91901`](https://basescan.org/address/0x80478A66C9D340B23258233200d60b7C60f91901) |
| Cloud (`CLOUD`) | [`0x9D6D4c194911f9AfA8E3D8dE9164eACE0F31532e`](https://basescan.org/address/0x9D6D4c194911f9AfA8E3D8dE9164eACE0F31532e) |
| Mag 5 (`MAG5`) | [`0x912e0a7C1a86e91FC291e8d567934F1c84e794c3`](https://basescan.org/address/0x912e0a7C1a86e91FC291e8d567934F1c84e794c3) |
| Big Tech (`BIGTECH`) | [`0x503968cb30048372Fb8cA99B674c4562CEe54545`](https://basescan.org/address/0x503968cb30048372Fb8cA99B674c4562CEe54545) |
| Crypto Rails (`RAILS`) | [`0x25BD6e12031800776B48689F90DC074dBA561ca5`](https://basescan.org/address/0x25BD6e12031800776B48689F90DC074dBA561ca5) |
| Semis (`SEMIS`) | [`0x4336fCd4ad436245459bD360507E4a6879C99c76`](https://basescan.org/address/0x4336fCd4ad436245459bD360507E4a6879C99c76) |

See [`deployments/base-mainnet.md`](deployments/base-mainnet.md) for deploy transactions.

## Architecture

- **Contracts:** Solidity 0.8.24, Foundry (`via_ir`, optimizer 200). `HaulFactory` deploys `Haul` vaults via `HaulDeployer`. `HaulZapper` + `MockDex` (buy and sell) handle testnet USDC buys and rebalances. `Faucet` drips mocks. `HaulNavOracle` prices EVEN for Morpho Blue.
- **App:** Vite, React 19, TypeScript, Tailwind 4, wagmi / viem, RainbowKit, TanStack Query, React Router, Framer Motion, Kubai Icons. An Express server serves the built UI, Coinbase / history proxies, `/llms.txt`, and first-write-wins thesis JSON under `/api/meta/:address`.
- **Persistence:** Set `DATA_DIR` (on Railway, `/data` on a volume). Thesis and the price cache live there; committed meta files are copied in on startup only if missing.
- **Chains:** Transactions on Base Sepolia (84532) against the mocks and canonical Morpho Blue. Display prices and icons from mainnet B20 metadata.
- **Hosting:** The app runs on Railway. The public URL is not listed in this repository.

## Run it locally

```bash
cd app && npm install && npm run dev
```

The UI talks to the deployed Sepolia and mainnet contracts via the network switch. On testnet you need a Base Sepolia wallet and can use the in-app faucet for mock stocks.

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
- These contracts are **not audited**. A small mainnet deployment exists; there is no bug bounty.

If you find a vulnerability, contact the maintainer via [X @hack_sometimes](https://x.com/hack_sometimes) rather than opening a public issue.

## Links

- Reviewer docs: [AGENTS.md](AGENTS.md) · [llms.txt](llms.txt)
- X: [@hack_sometimes](https://x.com/hack_sometimes)
- Contest: [Stocks Maxxing](https://www.base.org/stocksmaxxing) · [#StocksMaxxing](https://x.com/search?q=%23StocksMaxxing)
- Base: [@buildonbase](https://x.com/buildonbase)
- Security: [SECURITY.md](SECURITY.md)
