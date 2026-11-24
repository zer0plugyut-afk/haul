# Base mainnet (8453)

Small mainnet deployment, 24 November 2026, from the same cleaned source. Aerodrome Slipstream adapter, factory, zapper (EIP-712 approval + B20 policy checks), 0.5 haul-token minimum mint, six official-B20 hauls. Unaudited. Verified on Sourcify.

Native USDC: `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`. Slipstream router: `0x698Cb2b6dd822994581fEa6eA4Fc755d1363A92F`. Deployer / approver: `0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad`.

| Contract | Address | Deploy tx |
|---|---|---|
| AerodromeDex | `0x54901d4Db5d1f2f97e0A05A99D8cb238354a4780` | [`0x200fb2cd…`](https://basescan.org/tx/0x200fb2cdec09ab28683afa392b0367fd13e58e474ec4a20807ae1232b0a0b63c) |
| HaulFactory | `0xcc37240Cd9f05dFC96d32FAfc03CF933D24C6Cc3` | [`0x04f62319…`](https://basescan.org/tx/0x04f623199282ab27e66f73eb41b0100c0bc87d4b283aa2010ccfa6dcd4296f59) |
| HaulDeployer | `0x43eCF49466C59D6D3699cAd2716f951E3D603B10` | (created by the factory) |
| HaulZapper | `0x8869cF717f81c3D42d26ca05A2D70bDFbC78ca1e` | [`0xccab2d00…`](https://basescan.org/tx/0xccab2d002f39a4377a344502d13d59be0fe87d553bc03eafb5b71e25d5db5929) |
| EVEN | `0x80478A66C9D340B23258233200d60b7C60f91901` | [`0x5e2b70c7…`](https://basescan.org/tx/0x5e2b70c711a2080e8b2273965a4de30fe7cee4d1cdf070e4571413747be950f0) |
| CLOUD | `0x9D6D4c194911f9AfA8E3D8dE9164eACE0F31532e` | [`0xa355793d…`](https://basescan.org/tx/0xa355793dd4cb4c4795aae8f633cb8b16a4ebee86fd9d1a6163875fd10f94432c) |
| MAG5 | `0x912e0a7C1a86e91FC291e8d567934F1c84e794c3` | [`0xca1438e2…`](https://basescan.org/tx/0xca1438e28962367e417b8585a3a68d61dfbf4fc2fece435fd54fe2e4022753e7) |
| BIGTECH | `0x503968cb30048372Fb8cA99B674c4562CEe54545` | [`0x2f5ea38c…`](https://basescan.org/tx/0x2f5ea38cb657acff5d4cb6e67df07e6147ebb151a9129cf65a98e888f7d9cb58) |
| RAILS | `0x25BD6e12031800776B48689F90DC074dBA561ca5` | [`0xf4311c2f…`](https://basescan.org/tx/0xf4311c2fbc5923d93099b2dc888db6315d3a150d0e04e1568cf983defcbb34a4) |
| SEMIS | `0x4336fCd4ad436245459bD360507E4a6879C99c76` | [`0x508c8e62…`](https://basescan.org/tx/0x508c8e62580856ff5d345e65532a5564b3a0df87c6cf504bb4d3afbe9d8fd213) |

A 0.5 USDC buy through the zapper was simulated on a fork (`SIM_OK`: quote 0.499938 USDC, paid 0.495244 USDC, 0.49625 EVEN minted). No real mainnet buy was sent.
