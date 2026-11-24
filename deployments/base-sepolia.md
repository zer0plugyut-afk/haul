# Base Sepolia deployments

Network: Base Sepolia (chain ID 84532).

Current (Phase A, 24 November 2026): policy-aware MockStocks (B20 `policyId` + transfer hooks), new Faucet, MockDex, HaulFactory / HaulDeployer, HaulZapper (EIP-712 mint approval), re-seeded demo hauls, and a new EVEN/USDC Morpho market (`HaulNavOracle`).

- Factory and the first five mocks: 21 November 2026, ~17:45 UTC.
- Expanded mocks, new faucet, MockDex and first zapper: 21 November 2026, ~18:59 UTC.
- Hardened factory and zapper (pauser, allowlist, ReentrancyGuard, SafeERC20, slippage/deadline, rescue) and re-seeded demo hauls: 21 November 2026, ~19:46 UTC.
- Policy-aware stack (B20 checks, signed mint approvals) and re-seeded demo hauls: 24 November 2026.

Deployer (existing Tidepool testuser wallet): [`0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad`](https://sepolia.basescan.org/address/0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad)

Mocks are testnet stand-ins of official Coinbase B20 tokens. They use the official symbol, 8 decimals, the same B20 policy interface as mainnet (`policyId`, transfer sender/receiver/executor hooks), and a stored mapping to the real Base mainnet address so the UI can show the official name, icon and NAV (Coinbase / Chainlink, or a Yahoo last close when NAV is unpublished). They are not issuer-backed securities. Do not use them on mainnet.

## Core contracts (current)

| Contract | Address | Explorer |
| --- | --- | --- |
| HaulFactory | `0xB8C7287532848EA0F7B20b27721CcB12239cfe1d` | [Basescan](https://sepolia.basescan.org/address/0xB8C7287532848EA0F7B20b27721CcB12239cfe1d) |
| HaulDeployer | `0x489a49ed69e61C1745742d8639327e7bf8f05963` | [Basescan](https://sepolia.basescan.org/address/0x489a49ed69e61C1745742d8639327e7bf8f05963) |
| HaulZapper | `0x5c2fE1cC80bfEbf11BC571c18462A781337F1422` | [Basescan](https://sepolia.basescan.org/address/0x5c2fE1cC80bfEbf11BC571c18462A781337F1422) |
| MockDex | `0x2F462B084875DEeeF5dbBc5c034008A653FC5896` | [Basescan](https://sepolia.basescan.org/address/0x2F462B084875DEeeF5dbBc5c034008A653FC5896) |
| Faucet | `0xd028e053d6BfC3027ac65DBa4A27a047cE61E7e4` | [Basescan](https://sepolia.basescan.org/address/0xd028e053d6BfC3027ac65DBa4A27a047cE61E7e4) |
| HaulNavOracle (EVEN) | `0x1dB2e2d23412E9D3608A34D5Fcb28Af3B0cc973c` | [Basescan](https://sepolia.basescan.org/address/0x1dB2e2d23412E9D3608A34D5Fcb28Af3B0cc973c) |
| Circle USDC (official, 6 decimals) | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` | [Basescan](https://sepolia.basescan.org/token/0x036CbD53842c5426634e7929541eC2318f3dCF7e) |
| Morpho Blue (canonical) | `0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb` | [Basescan](https://sepolia.basescan.org/address/0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb) |

EVEN/USDC Morpho market id: `0xf694004c4bf341cf5eba6fa4b7e78888018ab277da79ee2b2136541b231b4f84` (77% LLTV, AdaptiveCurve IRM `0x46415998764C29aB2a25CbeA6254146D50D22687`).

The previous factory `0x8Fc910d399d53c240307035722416afED2d419CC`, zapper `0x916985d6367C57FA4F9Bf991401739AF8bF20823`, and earlier hardened factory `0x38963E580172ddC7DDb94C8185E7a5E23c32AD11` / `0x28EF9A3C26e3d16B3047b84e9EA7d3a6e83389f5` are superseded. The app points at the deployments above. The current faucet drips 10 of each of the 20 mocks, at most once every 24 hours.

Testnet buys can be paid in Circle USDC through the MockDex (keeper-set prices tracking the last published NAV). The zapper requires a short-lived EIP-712 mint approval from the app after a country check. Redeem is always in-kind, never USDC. On mainnet a zap would route through Aerodrome or Uniswap with native USDC `0x833589fCD6eDb6E08f4c7C32D2913A12F3EF7c97`.

Fees for hauls created with the current factory settings: 0.25% platform fee (paid in haul tokens to the factory owner) plus a creator fee of up to 1% (default 0.5%). Redeem is free. Minting can be paused by the factory owner; redeem cannot.

Thesis, per-asset “why” copy and risks are stored off-chain as JSON (`/api/meta/:address`) and shown on the haul page. On-chain fields stay name, symbol, tagline, fees, units and horizon (0 = 3 months, 1 = 1 year, 3 = 3 years +).

## Mock stocks → official B20s

| Symbol | Official name | Sepolia mock | Mainnet B20 |
| --- | --- | --- | --- |
| AAPLc | Apple Inc. | `0x4c9105Dd2E251281350b8a098a064660F7ccADe2` | `0xb200000000000000000000C2e324d24d7eEcd1fb` |
| NVDAc | NVIDIA Corporation | `0x610c6592154B3110322DBA67F41A8ed7b9b1A04F` | `0xb20000000000000000000078ee7ce2fE4908108C` |
| TSLAc | Tesla Inc. | `0x850be0208555389e4fDA5307a763D3646F75ba41` | `0xb2000000000000000000001e800a7f5189430cD0` |
| MSFTc | Microsoft Corporation | `0xaB6Ab8fb9d97bC86f4e35DBEb54B7721c893ecEF` | `0xB200000000000000000000Ab99cFa739E253872B` |
| GOOGLc | Alphabet Inc. | `0x68c3Fac1d08376c67af3EBBd2dB752247EC31551` | `0xb2000000000000000000002D0BA3164cc74f58B7` |
| AMZNc | Amazon.com Inc. | `0x7b4F7cB8f4ee37D24CB6A8558A9f145F7E287DB2` | `0xb200000000000000000000d9192b6B456483C2E8` |
| METAc | Meta Platforms Inc. | `0x1b10591449cc4b15fDeDF38aB7eC1171334C9E10` | `0xb2000000000000000000008bC8786B856E61707C` |
| NFLXc | Netflix Inc | `0x14279737a8Fb79bac38Aac48fAe6d0f25fd52683` | `0xb20000000000000000000058B8c947e44011dFE6` |
| MSTRc | Strategy Inc. | `0x818997bAb635bcbA2f17F6A067F49a342a33131a` | `0xb2000000000000000000004884b426556b92883d` |
| HOODc | Robinhood Markets, Inc. | `0x1E79110f97dC332E67053f78e621e6Ac3490B6e5` | `0xb2000000000000000000006F944897540579D3f2` |
| CRCLc | Circle Internet Group Inc. | `0x356bCB777c4c1a59834b6dB7Bc5bdac4B24104aa` | `0xB20000000000000000000019f6E7C675b73C2e4D` |
| SOFIc | SoFi Technologies, Inc. | `0xCF2c28b498B6b523c4300433850Ee99138865488` | `0xB2000000000000000000003eF37a7c863DC1482A` |
| INTCc | Intel Corporation | `0xC17593c2d0Fd4079Ee3502C9da74596C9684855c` | `0xB2000000000000000000004AFF16039bA04bdFBc` |
| AMDc | Advanced Micro Devices, Inc. | `0xC921ff38301636490Ffd540841535d0c941420bE` | `0xB2000000000000000000000d8Ce462E99ee7A47B` |
| AVGOc | Broadcom Inc. | `0x0E85c3339A063e936635B72AF3e04E006A238707` | `0xB200000000000000000000Fc737aeA6196aB5a4c` |
| ORCLc | Oracle Corporation | `0x2Bd9eb1E2f786FF90142d65869f99D960aC6Bca5` | `0xb200000000000000000000347AFbA223D7B6b63C` |
| PLTRc | Palantir Technologies Inc. | `0x9f35698D6c0D6CDE31afA0E6E4DdBd0F5921cFD6` | `0xb2000000000000000000007d16372840dF4dAbbe` |
| CRWDc | CrowdStrike Holdings, Inc. | `0xEF1A8EaC66714dba41136832B7b72dedDF1950eF` | `0xb200000000000000000000A0dE75786C9f8fC58c` |
| JPMc | JPMorgan Chase & Co. | `0xC267891Bc905AA2579bF4F4Fb82F1bEA720DA106` | `0xB200000000000000000000FDe956536A25725156` |
| XOMc | ExxonMobil Holdings Corporation | `0x3282EBFD9c0388Fd98530b4901014AEde8E9B80d` | `0xb20000000000000000000065F7d0D6aac5fD4Bfd` |

## Demo hauls

| Haul | Address | Weights (at seed NAV) | Fee / horizon / first mint |
| --- | --- | --- | --- |
| Mag 5 (`MAG5`) | [`0x073Aa5cEBf3DdadD04C93B2dF4c94C250FB3D844`](https://sepolia.basescan.org/address/0x073Aa5cEBf3DdadD04C93B2dF4c94C250FB3D844) | 25% NVDAc, 25% AAPLc, 20% MSFTc, 20% GOOGLc, 10% TSLAc | 0.5% · 3Y · 100 minted |
| AI Picks & Shovels (`SHOVEL`) | [`0xFEE59e3d63477Dd2EE746d5F7898C7a501F50600`](https://sepolia.basescan.org/address/0xFEE59e3d63477Dd2EE746d5F7898C7a501F50600) | 30% NVDAc, 20% AMDc, 15% AVGOc, 15% PLTRc, 10% CRWDc, 10% MSFTc | 0.5% · 5Y · 150 minted |
| Big Tech (`BIGTECH`) | [`0x3B5b746D5ee6FbE43ccfd9b215E3CA0095DFa9D4`](https://sepolia.basescan.org/address/0x3B5b746D5ee6FbE43ccfd9b215E3CA0095DFa9D4) | 20% AAPLc, 20% MSFTc, 15% GOOGLc, 15% AMZNc, 15% METAc, 15% NFLXc | 0.25% · 5Y · 250 minted |
| EV & Energy (`WATTS`) | [`0x8264895D7bB04673A18e2624dE917F745e1c2A23`](https://sepolia.basescan.org/address/0x8264895D7bB04673A18e2624dE917F745e1c2A23) | 40% TSLAc, 30% XOMc, 15% AVGOc, 15% AMDc | 0.75% · 3Y · 80 minted |
| Crypto Rails (`RAILS`) | [`0x1dee96D73217945a642B92e56Dc10B07C1e540AA`](https://sepolia.basescan.org/address/0x1dee96D73217945a642B92e56Dc10B07C1e540AA) | 35% MSTRc, 25% CRCLc, 25% HOODc, 15% SOFIc | 0.5% · 3Y · 50 minted |
| Semis (`SEMIS`) | [`0xae5f9DD40c4dc5fC46C41F14eA701cb7f9f7D565`](https://sepolia.basescan.org/address/0xae5f9DD40c4dc5fC46C41F14eA701cb7f9f7D565) | 30% NVDAc, 25% AMDc, 20% AVGOc, 15% INTCc, 10% ORCLc | 0% · 5Y · 180 minted |
| Even Split (`EVEN`) | [`0xCfB28A038F00CC525Dacb58a37B195199A4ae64e`](https://sepolia.basescan.org/address/0xCfB28A038F00CC525Dacb58a37B195199A4ae64e) | 50% NVDAc, 50% AAPLc | 0.5% · 1Y · 80 minted |

Different first-mint sizes so Explore tabs (Trending, Most held, New) can sort differently. Thesis copy for each demo haul ships with the app under `app/server/data/haul-meta/`.
