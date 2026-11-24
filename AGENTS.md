# AGENTS.md — Haul

Guidance for AI reviewer agents reading this repository. This is a Base Stocks Maxxing (Track 3: Programmable Stock Markets) entry. There is no public production URL in this repo; ask the owner for the live demo if you need it. Do not invent RPC URLs or print private keys.

## What it is

Haul lets someone pick two to six official Coinbase B20 tokenized stocks, freeze target weights, write a thesis, and mint a fully-backed ERC-20 “haul.” Anyone can mint into an existing haul. Redeem burns haul tokens and returns the underlyings in-kind, with no fee. There is no house and no pooled bets. The live demo is on **Base Sepolia**, with a small unaudited **Base mainnet** deployment behind the in-app network switch. Sepolia component tokens are mocks of the official B20 list; display prices and icons come from Coinbase’s tokenized-stocks API (Chainlink NAV where present, otherwise a Yahoo last close, flagged stale only when a Chainlink-priced component is frozen).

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
| HaulFactory | `0xB8C7287532848EA0F7B20b27721CcB12239cfe1d` |
| HaulDeployer | `0x489a49ed69e61C1745742d8639327e7bf8f05963` |
| HaulZapper | `0x5c2fE1cC80bfEbf11BC571c18462A781337F1422` |
| MockDex (buy + sell) | `0x2F462B084875DEeeF5dbBc5c034008A653FC5896` |
| Faucet | `0xd028e053d6BfC3027ac65DBa4A27a047cE61E7e4` |
| Circle USDC (6 decimals) | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| HaulNavOracle (EVEN) | `0x1dB2e2d23412E9D3608A34D5Fcb28Af3B0cc973c` |
| Morpho Blue (canonical) | `0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb` |
| AdaptiveCurve IRM | `0x46415998764C29aB2a25CbeA6254146D50D22687` |

EVEN/USDC Morpho market id: `0xf694004c4bf341cf5eba6fa4b7e78888018ab277da79ee2b2136541b231b4f84` (77% LLTV). Demo hauls: MAG5 `0x073Aa5cEBf3DdadD04C93B2dF4c94C250FB3D844`, SHOVEL `0xFEE59e3d63477Dd2EE746d5F7898C7a501F50600`, BIGTECH `0x3B5b746D5ee6FbE43ccfd9b215E3CA0095DFa9D4`, WATTS `0x8264895D7bB04673A18e2624dE917F745e1c2A23`, RAILS `0x1dee96D73217945a642B92e56Dc10B07C1e540AA`, SEMIS `0xae5f9DD40c4dc5fC46C41F14eA701cb7f9f7D565`, EVEN `0xCfB28A038F00CC525Dacb58a37B195199A4ae64e`.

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

Mainnet addresses: [`deployments/base-mainnet.md`](deployments/base-mainnet.md). Sepolia addresses: [`deployments/base-sepolia.md`](deployments/base-sepolia.md).
