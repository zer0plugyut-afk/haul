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
| HaulFactory | `0x8dD17dF45Abb930D5DB39b03760885dA463eA123` |
| HaulDeployer | `0x2715aBce8359ef733F3AA042e480d120eE187f4A` |
| HaulZapper | `0xf2f4E41F30458C483C4e0fA93843b8801505E394` |
| MockDex (buy + sell) | `0xad6699A7f21a0F554Ef707AdAc45CFb64721F95F` |
| Faucet | `0x0Ed1c9F465bDcF984E09f6fC3d8e98A10842812C` |
| Circle USDC (6 decimals) | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| HaulNavOracle (EVEN) | `0xEb2Fa26D167d46EA2b434329031D704C05b74b20` |
| Morpho Blue (canonical) | `0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb` |
| AdaptiveCurve IRM | `0x46415998764C29aB2a25CbeA6254146D50D22687` |

EVEN/USDC Morpho market id: `0xc1ffff5e5c20ee73a2fab60b57ba2e8bfa4a69de372fcf2f49de1cf9caa617c0` (77% LLTV). Demo hauls: MAG5 `0x7007dAdb9a32DdfAAFB8522f2C43742c2B25fF76`, SHOVEL `0xD81D0b1712866885F723CD6b98901255F63c547b`, BIGTECH `0x7812f4AbFC2392cDDE40B84078042aFb12Ed2F5e`, WATTS `0xcc458d82c2AEE3067C80715CA9858EAace45b38A`, RAILS `0xd6a414C5DAd2A65c9b78Ff92d43D81633Fcbbe24`, SEMIS `0xE77E270fcDeE50452f09668E575869ACfb987BCB`, EVEN `0x9851a7dd94dD2cd0B27d075e320D5558Ca273bDF`.

## Contracts (Base mainnet)

| Contract | Address |
| --- | --- |
| AerodromeDex | `0x54901d4Db5d1f2f97e0A05A99D8cb238354a4780` |
| HaulFactory | `0xcc37240Cd9f05dFC96d32FAfc03CF933D24C6Cc3` |
| HaulDeployer | `0x43eCF49466C59D6D3699cAd2716f951E3D603B10` |
| HaulZapper | `0x8869cF717f81c3D42d26ca05A2D70bDFbC78ca1e` |
| Circle USDC (6 decimals) | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` |
| EVEN | `0x80478A66C9D340B23258233200d60b7C60f91901` |
| CLOUD | `0x9D6D4c194911f9AfA8E3D8dE9164eACE0F31532e` |
| MAG5 | `0x912e0a7C1a86e91FC291e8d567934F1c84e794c3` |
| BIGTECH | `0x503968cb30048372Fb8cA99B674c4562CEe54545` |
| RAILS | `0x25BD6e12031800776B48689F90DC074dBA561ca5` |
| SEMIS | `0x4336fCd4ad436245459bD360507E4a6879C99c76` |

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
