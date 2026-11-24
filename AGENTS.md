# AGENTS.md — Haul

Guidance for AI reviewer agents reading this repository. This is a Base Stocks Maxxing (Track 3: Programmable Stock Markets) entry. There is no public production URL in this repo; ask the owner for the live demo if you need it. Do not invent RPC URLs or print private keys.

## What it is

Haul lets someone pick two to six official Coinbase B20 tokenized stocks, freeze target weights, write a thesis, and mint a fully-backed ERC-20 “haul.” Anyone can mint into an existing haul. Redeem burns haul tokens and returns the underlyings in-kind, with no fee. There is no house and no pooled bets. The live demo is on **Base Sepolia only**. Sepolia component tokens are mocks of the official B20 list; display prices and icons come from Coinbase’s tokenized-stocks API (Chainlink NAV where present, otherwise a Yahoo last close, flagged stale only when a Chainlink-priced component is frozen).

## Architecture

- **On-chain (Base Sepolia, 84532):** `HaulFactory` deploys `Haul` vaults (creation bytecode lives in `HaulDeployer` so the factory stays under the 24 KB cap). `HaulZapper` buys components with official Circle USDC through `MockDex` and mints. `Faucet` drips mocks. `Haul.rebalance()` trades through MockDex when drift exceeds a 5% band and pays the caller a 0.10% USDC keeper reward. `HaulNavOracle` prices a haul for Morpho Blue.
- **App:** Vite + React 19 + TypeScript + Tailwind 4, wagmi/viem, RainbowKit, TanStack Query, React Router. Express (`app/server/index.mjs`) serves `app/dist`, proxies Coinbase/Yahoo, and stores first-write-wins thesis JSON at `POST/GET /api/meta/:address`.
- **Persistence:** Thesis and the Yahoo price cache live under `DATA_DIR` when set (Railway volume mounted at `/data`), otherwise under `app/server/data/haul-meta` and `app/.cache`. On startup, committed meta files are copied into `DATA_DIR/haul-meta` only if missing (never overwritten).
- **Not shipped:** Nested hauls (a haul as a component of another haul) were considered and dropped. Agent mode is a Coming soon page only.

## Repo map

| Path | What |
| --- | --- |
| `src/` | Solidity: Haul, factory, deployer, zapper, MockDex, faucet, mocks, `src/morpho/HaulNavOracle.sol` |
| `script/` | Foundry deploys, including `DeployProgrammable.s.sol` and `MorphoMarket.s.sol` |
| `test/` | Foundry tests (mint/redeem, rebalance, MockDex, security, invariants) |
| `app/src/` | UI: pages under `pages/`, wallet in `wagmi.ts` and `components/ConnectButton.tsx`, addresses in `contracts.ts`, Morpho ABI in `morpho.ts` |
| `app/server/` | Express API and committed thesis JSON in `data/haul-meta/` |
| `app/public/llms.txt` | Same llms.txt the app serves at `/llms.txt` |
| `docs/shots/` | README screenshots |
| `deployments/` | Additional address notes |

## Contracts (Base Sepolia)

Deployer (also factory owner / pauser / platform recipient): `0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad`.

| Contract | Address |
| --- | --- |
| HaulFactory | `0x8Fc910d399d53c240307035722416afED2d419CC` |
| HaulDeployer | `0x5683bCF063A10C310944F1EB99c66D3507e513B7` |
| HaulZapper | `0x916985d6367C57FA4F9Bf991401739AF8bF20823` |
| MockDex (buy + sell) | `0xEF22aeA1897b58e64f7d7a198b160ABdEaa7654D` |
| Faucet | `0x5838c70C76Aa7b8075C3b81F53881458dF354Fd9` |
| Circle USDC (6 decimals) | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| HaulNavOracle (EVEN) | `0x74aE64020f26659c7dC5D09FC2A6d3e75680b22D` |
| Morpho Blue (canonical) | `0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb` |
| AdaptiveCurve IRM | `0x46415998764C29aB2a25CbeA6254146D50D22687` |

EVEN/USDC Morpho market id: `0x1a4ca20df2c1d0d70f16cd073606f582911cbb0b556f142a1f5933ffa31af1cd` (77% LLTV). Demo hauls: MAG5 `0x7DC39a817e2e2225aB93Dd34eb115c81476Ac5cE`, SHOVEL `0x0cde3BA4EEA905B4691a6f294be6F47a5d2dfd3c`, BIGTECH `0xc8767dB18684E9F993D2a14e795b064adA5A0F36`, WATTS `0xbDD04b70C5cBEAe04287535BCd8C31eff7C8fc1a`, RAILS `0x3018bF2eC5e2E504c25B41ABa2aBE80796fACFcB`, SEMIS `0xded547c181Ca4d2635EB0E6C175951ac2179B3a5`, EVEN `0x36392Ec3Eb0C189a02AAD540363b587e96575fDA`.

Older factories (`0x38963E58…`, `0x28EF9A3C…`) are superseded; the app points at the addresses above.

## Build, test, run

```bash
forge test
cd app && npm install && npm run dev    # UI + API, already talks to Sepolia
cd app && npm run build                 # tsc + vite, output in app/dist
```

Do not deploy contracts to mainnet from this repo. Do not print private keys or RPC URLs. Need a Base Sepolia wallet; the in-app faucet drips mock stocks. Official Circle USDC is used for zaps and Morpho.

## Key flows

1. **Create.** `/create` picks 2–6 B20s, sets weights (stored on-chain as target bps + units), thesis/why/risks/horizon, fee (0–1%) and min buy. `createHaul` deploys the vault, then `POST /api/meta/:address` saves the thesis (first write wins). Default drift band is 5%.
2. **Buy.** In-kind `Haul.mint`, or `HaulZapper.mintWithUsdc` (approve USDC, MockDex buy each component, mint, send haul tokens). Slippage cap + deadline.
3. **Redeem.** `Haul.redeem` — always on, free, in-kind, never USDC.
4. **NAV.** Haul page shows NAV per token from holdings at official prices, MockDex mint price, and premium/discount, plus a target-weight backtest (`GET /api/backtest`). The stale-NAV banner only counts Chainlink-priced components.
5. **Rebalance.** If max weight drift ≥ `driftBandBps` (default 500), anyone calls `rebalance()`. Sells overweight / buys underweight on MockDex, 1% slippage cap, 0.10% USDC keeper reward, then rewrites units per haul. After the EVEN proof, prices were restored so the button can stay eligible.
6. **Leaderboard.** `/creators` ranks by backtested performance, then estimated mint fees; `/creators/:address` is the public creator page.
7. **Morpho collateral.** `/collateral` reads the live EVEN/USDC Morpho Blue market (supplied, borrowed, LTV, health) and lets a connected wallet deposit EVEN and borrow USDC.
8. **Sign-in.** Custom card: “Continue with Base” is disabled on this Sepolia demo (Base Account is mainnet-only) with a Mainnet only tag. “Other wallets” opens RainbowKit (default list, including MetaMask). The MetaMask demo path is Sign in → Other wallets → MetaMask.

## Trust assumptions and limits

- Testnet only. Mocks are not issuer-backed securities. MockDex prices are keeper-set (intended to track official NAVs) and are not an AMM.
- Display NAVs can come from Yahoo when a Chainlink/Coinbase NAV is missing; those Yahoo rows do not drive the stale banner.
- Thesis JSON is off-chain, first-write-wins, and is not enforced by the vault. Persist it on a volume in production (`DATA_DIR`).
- Morpho market is a Sepolia prototype (test USDC, MockDex-based oracle), not a mainnet listing. LLTV 77%.
- Mint can be paused globally or per haul; redeem cannot. Factory/owner cannot withdraw component inventory.
- Eligibility: intended for non-US persons; the app has a US gate. Not investment advice.
- Agent mode is not live.
