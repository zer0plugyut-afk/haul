# Security

Haul is a testnet contest demo on **Base Sepolia**. It is not audited. Do not deposit mainnet funds. Tokenized stocks give price exposure only and are not available to US persons or restricted regions.

## What the contracts guarantee

- **Fully backed mints.** Minting pulls the exact component amounts (rounded up) before new haul tokens are created. Fees are paid in newly minted haul tokens, not by taking inventory out of the vault.
- **Free, unpausable redeem.** Burning haul tokens returns a pro-rata share of each component (rounded down). Redeem cannot be paused by the owner, the pauser, or a global mint pause.
- **Frozen baskets.** Component tokens, units, and the creator fee are set at creation and cannot be changed.
- **Fee caps.** Creator fee ≤ 1%. Platform fee on new hauls ≤ 0.5% (default 0.25%).
- **Allowlist.** A haul can only be created from factory-allowlisted tokens (the official mock B20s on this deployment).
- **Pauser role.** The owner may assign a pauser. Owner or pauser can pause minting globally or on a single haul (for example if NAV is stale). This also blocks USDC buys through the zapper. Redeem still works.
- **ReentrancyGuard** on `mint`, `redeem`, and `mintWithUsdc`.
- **SafeERC20** for all token transfers and approvals.
- **Slippage and deadline** on `HaulZapper.mintWithUsdc` (`maxUsdc`, `deadline`).
- **Rescue is narrow.** The factory owner can recover a *non-component* token accidentally sent to a haul, or a token sent to the factory. Backing inventory cannot be moved. The zapper owner cannot rescue USDC.

## What they do not guarantee

- Display prices come from Coinbase’s tokenized-stock NAV (Chainlink) or, when that is unpublished, a Yahoo last close. They are not bids, asks, or an execution price.
- The testnet MockDex is a keeper-priced shop, not an AMM. A mainnet zap would route through Aerodrome or Uniswap with native USDC.
- Off-chain thesis / why / risks JSON is first-write-wins metadata, not an on-chain guarantee.
- Invariant tests cover vault solvency and “redeem still works while paused” under a mint/redeem fuzzer. They are not a substitute for an audit.

## Roles

| Role | Can |
| --- | --- |
| Factory owner | Transfer ownership, set pauser, allowlist, platform fee/recipient, rescue non-component tokens |
| Pauser (and owner) | Pause/unpause minting globally or per haul |
| Haul creator | Receive the creator fee on mints; cannot pause, cannot sweep the vault |
| Anyone | Create a haul from allowlisted tokens, mint (if unpaused), redeem |

## Reporting

If you think you have found a vulnerability, contact [@hack_sometimes](https://x.com/hack_sometimes). Please do not open a public issue with an exploit.

## Tools

- Foundry unit, fuzz (`test_vaultStaysSolventOnOddAmounts`) and invariant tests (`invariant_backingCoversSupply`, `invariant_redeemPathWhenPaused`, `invariant_supplyIsSumOfKnownHoldersPlus`).
- Slither static analysis (see `slither-report.md`).
