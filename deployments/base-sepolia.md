# Base Sepolia deployments

Network: Base Sepolia (chain ID 84532).

- Factory and the first five mocks: 21 November 2026, ~17:45 UTC.
- Expanded mocks, new faucet, MockDex and first zapper: 21 November 2026, ~18:59 UTC.
- Hardened factory and zapper (pauser, allowlist, ReentrancyGuard, SafeERC20, slippage/deadline, rescue) and re-seeded demo hauls: 21 November 2026, ~19:26 UTC.

Deployer (existing Tidepool testuser wallet): [`0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad`](https://sepolia.basescan.org/address/0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad)

Mocks are testnet stand-ins of official Coinbase B20 tokens. They use the official symbol, 8 decimals, and a stored mapping to the real Base mainnet address so the UI can show the official name, icon and NAV (Coinbase / Chainlink, or a Yahoo last close when NAV is unpublished). They are not issuer-backed securities. Do not use them on mainnet.

## Core contracts

| Contract | Address | Explorer |
| --- | --- | --- |
| HaulFactory (hardened) | `0x2A6E4A908E3D9B911e48EAEb7dcF80251F80FB30` | [Basescan](https://sepolia.basescan.org/address/0x2A6E4A908E3D9B911e48EAEb7dcF80251F80FB30) |
| Faucet | `0x5838c70C76Aa7b8075C3b81F53881458dF354Fd9` | [Basescan](https://sepolia.basescan.org/address/0x5838c70C76Aa7b8075C3b81F53881458dF354Fd9) |
| MockDex | `0x86adc56b9642e0c0830A8266E6F862A557246F29` | [Basescan](https://sepolia.basescan.org/address/0x86adc56b9642e0c0830A8266E6F862A557246F29) |
| HaulZapper (hardened) | `0xe156496F98D87B4017B5fBc24281a0D4089C573d` | [Basescan](https://sepolia.basescan.org/address/0xe156496F98D87B4017B5fBc24281a0D4089C573d) |
| Circle USDC (official, 6 decimals) | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` | [Basescan](https://sepolia.basescan.org/token/0x036CbD53842c5426634e7929541eC2318f3dCF7e) |

The original faucet at `0x63f7531E0d158Ae6c7485fa7728729e1b436dd66` is superseded. The previous factory `0x28EF9A3C26e3d16B3047b84e9EA7d3a6e83389f5` and zapper `0x6AadD7661Da52F41BA29bEB8904B753B467eE54a` are superseded by the hardened deployments above; earlier demo hauls remain on the old factory but the app points at the new one. The new faucet drips 10 of each of the 20 mocks, at most once every 24 hours.

Testnet buys can be paid in Circle USDC through the MockDex (keeper-set prices tracking the last published NAV). Redeem is always in-kind, never USDC. On mainnet a zap would route through Aerodrome or Uniswap with native USDC `0x833589fCD6eDb6E08f4c7C32D2913A12F3EF7c97`.

Fees for hauls created with the current factory settings: 0.25% platform fee (paid in haul tokens to the factory owner) plus a creator fee of up to 1% (default 0.5%). Redeem is free. Minting can be paused by the factory owner; redeem cannot.

Thesis, per-asset “why” copy and risks are stored off-chain as JSON (`/api/meta/:address`) and shown on the haul page. On-chain fields stay name, symbol, tagline, fees, units and horizon (0 = 3 months, 1 = 1 year, 3 = 3 years +).

## Mock stocks → official B20s

| Symbol | Official name | Sepolia mock | Mainnet B20 |
| --- | --- | --- | --- |
| AAPLc | Apple Inc. | `0x589e1fd102b632221a7beD9106c38332860BE511` | `0xb200000000000000000000C2e324d24d7eEcd1fb` |
| NVDAc | NVIDIA Corporation | `0x9309bc588C1B98b76abD97392462052Fddb6cB3e` | `0xb20000000000000000000078ee7ce2fE4908108C` |
| TSLAc | Tesla Inc. | `0xA2F703C583f64D8367fEE29AB008D6c14AF33B38` | `0xb2000000000000000000001e800a7f5189430cD0` |
| MSFTc | Microsoft Corporation | `0x767A314A81559c1050eD1C9793fe947Da10980b8` | `0xB200000000000000000000Ab99cFa739E253872B` |
| GOOGLc | Alphabet Inc. | `0x7e1d12eEbd08959bA7a3719D9E87D05e19ff464D` | `0xb2000000000000000000002D0BA3164cc74f58B7` |
| AMZNc | Amazon.com Inc. | `0x80EFdf9Af8Ec596BD629AC20975c2C198a50621B` | `0xb200000000000000000000d9192b6B456483C2E8` |
| METAc | Meta Platforms Inc. | `0x374337D2aD8D3851CdF7Dd95E808143f6C231626` | `0xb2000000000000000000008bC8786B856E61707C` |
| NFLXc | Netflix Inc | `0xB51C78f0f48fb5D8F621fBBdC12162908F04EA5d` | `0xb20000000000000000000058B8c947e44011dFE6` |
| MSTRc | Strategy Inc. | `0xc2A8208A25d46758bd27B84DEA856F5161225eC1` | `0xb2000000000000000000004884b426556b92883d` |
| HOODc | Robinhood Markets, Inc. | `0x0Ab9d0a78bc65a0A1a46303Ea810A7c2BBb060c6` | `0xb2000000000000000000006F944897540579D3f2` |
| CRCLc | Circle Internet Group Inc. | `0x3F6c1E36fB7Eab8Dd7f669EB8d98B405ca578BB6` | `0xB20000000000000000000019f6E7C675b73C2e4D` |
| SOFIc | SoFi Technologies, Inc. | `0x3f722E8B7f602d393E4B9720B932525f1544BE13` | `0xB2000000000000000000003eF37a7c863DC1482A` |
| INTCc | Intel Corporation | `0x1064B838b51FF3b34518004b8bE0f11942e51385` | `0xB2000000000000000000004AFF16039bA04bdFBc` |
| AMDc | Advanced Micro Devices, Inc. | `0x70Bd0310a46eb934a4395572779f8053eb75117d` | `0xB2000000000000000000000d8Ce462E99ee7A47B` |
| AVGOc | Broadcom Inc. | `0xd34CbCC9b2e4f269719D0ea5E902aa942C4086d1` | `0xB200000000000000000000Fc737aeA6196aB5a4c` |
| ORCLc | Oracle Corporation | `0xbB063558B15898002F6B6ba81ab611fb99C8C974` | `0xb200000000000000000000347AFbA223D7B6b63C` |
| PLTRc | Palantir Technologies Inc. | `0x6c0216d6f5868d753Af912175A99738E09c6aB12` | `0xb2000000000000000000007d16372840dF4dAbbe` |
| CRWDc | CrowdStrike Holdings, Inc. | `0x51dE033aEcFB2018b6b397FA049a2bce96E9a6a5` | `0xb200000000000000000000A0dE75786C9f8fC58c` |
| JPMc | JPMorgan Chase & Co. | `0x8e685EE8B43efC53D2B7b1336fd0134DA9B1092a` | `0xB200000000000000000000FDe956536A25725156` |
| XOMc | ExxonMobil Holdings Corporation | `0xC036C730C29d3C53862F0796bEA3A9fbf058fE26` | `0xb20000000000000000000065F7d0D6aac5fD4Bfd` |

## Demo hauls

| Haul | Address | Weights (at seed NAV) | Fee / horizon / first mint |
| --- | --- | --- | --- |
| Mag 5 (`MAG5`) | [`0x1d9293c950B6b6846e8CFA169B5b19B7394bAB26`](https://sepolia.basescan.org/address/0x1d9293c950B6b6846e8CFA169B5b19B7394bAB26) | 25% NVDAc, 25% AAPLc, 20% MSFTc, 20% GOOGLc, 10% TSLAc | 0.5% · 3Y · 100 minted |
| AI Picks & Shovels (`SHOVEL`) | [`0x309dc09c33f1B6d6BD41Ef5E18269928A7F5920b`](https://sepolia.basescan.org/address/0x309dc09c33f1B6d6BD41Ef5E18269928A7F5920b) | 30% NVDAc, 20% AMDc, 15% AVGOc, 15% PLTRc, 10% CRWDc, 10% MSFTc | 0.5% · 5Y · 150 minted |
| Big Tech (`BIGTECH`) | [`0x45BCCAAfDd40AeB2482a1B1148D7B4e1367BA2FF`](https://sepolia.basescan.org/address/0x45BCCAAfDd40AeB2482a1B1148D7B4e1367BA2FF) | 20% AAPLc, 20% MSFTc, 15% GOOGLc, 15% AMZNc, 15% METAc, 15% NFLXc | 0.25% · 5Y · 250 minted |
| EV & Energy (`WATTS`) | [`0xB738BA72f9DD58aFffcb5B6e71296514B28e31ce`](https://sepolia.basescan.org/address/0xB738BA72f9DD58aFffcb5B6e71296514B28e31ce) | 40% TSLAc, 30% XOMc, 15% AVGOc, 15% AMDc | 0.75% · 3Y · 80 minted |
| Crypto Rails (`RAILS`) | [`0x361149Cd4E0c64e44e08f81dFfD4a99EB122f0B2`](https://sepolia.basescan.org/address/0x361149Cd4E0c64e44e08f81dFfD4a99EB122f0B2) | 35% MSTRc, 25% CRCLc, 25% HOODc, 15% SOFIc | 0.5% · 3Y · 50 minted |
| Semis (`SEMIS`) | [`0xC115D64Eb8b5a79dFCb1442B1B4643f48a185Faa`](https://sepolia.basescan.org/address/0xC115D64Eb8b5a79dFCb1442B1B4643f48a185Faa) | 30% NVDAc, 25% AMDc, 20% AVGOc, 15% INTCc, 10% ORCLc | 0% · 5Y · 180 minted |

Different first-mint sizes so Explore tabs (Trending, Most held, New) can sort differently. Thesis copy for each demo haul ships with the app under `app/server/data/haul-meta/`.
