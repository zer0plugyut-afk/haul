# Base Sepolia deployments

Network: Base Sepolia (chain ID 84532). Deployed 21 November 2026, ~17:45 UTC.
Deployer (existing Tidepool testuser wallet): [`0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad`](https://sepolia.basescan.org/address/0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad)

Mocks are testnet stand-ins, not issuer-backed securities. Do not use them on mainnet.

| Contract | Address | Explorer |
| --- | --- | --- |
| HaulFactory | `0x28EF9A3C26e3d16B3047b84e9EA7d3a6e83389f5` | [Basescan](https://sepolia.basescan.org/address/0x28EF9A3C26e3d16B3047b84e9EA7d3a6e83389f5) |
| Faucet | `0x63f7531E0d158Ae6c7485fa7728729e1b436dd66` | [Basescan](https://sepolia.basescan.org/address/0x63f7531E0d158Ae6c7485fa7728729e1b436dd66) |
| AAPLc (Apple Inc. (Testnet Mock)) | `0x589e1fd102b632221a7beD9106c38332860BE511` | [Basescan](https://sepolia.basescan.org/address/0x589e1fd102b632221a7beD9106c38332860BE511) |
| NVDAc (NVIDIA Corp. (Testnet Mock)) | `0x9309bc588C1B98b76abD97392462052Fddb6cB3e` | [Basescan](https://sepolia.basescan.org/address/0x9309bc588C1B98b76abD97392462052Fddb6cB3e) |
| TSLAc (Tesla Inc. (Testnet Mock)) | `0xA2F703C583f64D8367fEE29AB008D6c14AF33B38` | [Basescan](https://sepolia.basescan.org/address/0xA2F703C583f64D8367fEE29AB008D6c14AF33B38) |
| MSFTc (Microsoft Corp. (Testnet Mock)) | `0x767A314A81559c1050eD1C9793fe947Da10980b8` | [Basescan](https://sepolia.basescan.org/address/0x767A314A81559c1050eD1C9793fe947Da10980b8) |
| GOOGLc (Alphabet Inc. (Testnet Mock)) | `0x7e1d12eEbd08959bA7a3719D9E87D05e19ff464D` | [Basescan](https://sepolia.basescan.org/address/0x7e1d12eEbd08959bA7a3719D9E87D05e19ff464D) |

The faucet drips 10 of each mock to a given address at most once every 24 hours, and was funded with 100,000 of each mock.

Fees for hauls created with the current factory settings: 0.25% platform fee (paid in haul tokens to the factory owner) plus a creator fee of up to 1% (default 0.5%). Redeem is free. Minting can be paused by the factory owner; redeem cannot.

## Demo haul

| Haul | Address | Explorer |
| --- | --- | --- |
| Mag 5 (MAG5) | `0x6003737a792e64Aa2526a9935810E8fE1fD3260B` | [Basescan](https://sepolia.basescan.org/address/0x6003737a792e64Aa2526a9935810E8fE1fD3260B) |

Created 21 November 2026. Weights at last published NAV: 25% NVDAc, 25% AAPLc, 20% MSFTc, 20% GOOGLc, 10% TSLAc. The deployer minted 100 haul tokens (gross) as a demo. Creator fee 0.5%, platform fee 0.25%, horizon 3Y, min buy $20.
