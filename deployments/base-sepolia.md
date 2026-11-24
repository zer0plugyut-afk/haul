# Base Sepolia (84532)

Redeployed 24 November 2026 from the cleaned source (official B20 interfaces, EIP-712 zapper approvals, policy-aware mocks). Verified on Sourcify.

| Contract | Address | Deploy tx |
|---|---|---|
| HaulFactory | `0x8dD17dF45Abb930D5DB39b03760885dA463eA123` | [`0x3f097d8b…`](https://sepolia.basescan.org/tx/0x3f097d8b9e89f5e9a4a1c0990db681d46635357c42ec316ace0186b3bd375322) |
| HaulDeployer | `0x2715aBce8359ef733F3AA042e480d120eE187f4A` | (created by the factory) |
| HaulZapper | `0xf2f4E41F30458C483C4e0fA93843b8801505E394` | [`0xd3966a30…`](https://sepolia.basescan.org/tx/0xd3966a301c3c91a79563adebf1bc7023a5a22be7ad0b69337b8a8f38877affab) |
| MockDex | `0xad6699A7f21a0F554Ef707AdAc45CFb64721F95F` | [`0xb2089041…`](https://sepolia.basescan.org/tx/0xb2089041c86d9a8bd2901876f05510e72948503907e41fb2a82874b2c26f0893) |
| Faucet | `0x0Ed1c9F465bDcF984E09f6fC3d8e98A10842812C` | [`0xa641d95c…`](https://sepolia.basescan.org/tx/0xa641d95c9f5157f670c27c56868c311214ae8a053594fd01f9a056140b7224e3) |
| EVEN | `0x9851a7dd94dD2cd0B27d075e320D5558Ca273bDF` | |
| HaulNavOracle | `0xEb2Fa26D167d46EA2b434329031D704C05b74b20` | [`0xf122d889…`](https://sepolia.basescan.org/tx/0xf122d889956f2d6fd5bd5b61395193411245eaaf40534e3b11b370a8fa4d9fbd) |

Deployer / approver: `0x38A9D3dB2Daf0f623c0b9777B64d3Fbc42e444Ad`.

EVEN/USDC Morpho Blue market id: `0xc1ffff5e5c20ee73a2fab60b57ba2e8bfa4a69de372fcf2f49de1cf9caa617c0` (77% LLTV, AdaptiveCurve IRM). Canonical Morpho: `0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb`. Circle USDC: `0x036CbD53842c5426634e7929541eC2318f3dCF7e`.

Seeded hauls: MAG5 `0x7007dAdb9a32DdfAAFB8522f2C43742c2B25fF76`, SHOVEL `0xD81D0b1712866885F723CD6b98901255F63c547b`, BIGTECH `0x7812f4AbFC2392cDDE40B84078042aFb12Ed2F5e`, WATTS `0xcc458d82c2AEE3067C80715CA9858EAace45b38A`, RAILS `0xd6a414C5DAd2A65c9b78Ff92d43D81633Fcbbe24`, SEMIS `0xE77E270fcDeE50452f09668E575869ACfb987BCB`, EVEN `0x9851a7dd94dD2cd0B27d075e320D5558Ca273bDF`.

Mock stock addresses are listed in `app/src/contracts.ts`.
