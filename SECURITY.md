# Security

Haul is a testnet contest demo. These contracts are not audited. Do not put mainnet funds in them, and do not treat this document as an audit report.

## What the contracts guarantee

- A haul is an ERC-20 fully backed by a frozen list of two to six allowlisted component tokens.
- Minting deposits the exact (ceiling-rounded) component amounts and may take a creator fee (capped at 1%) and a platform fee (capped at 0.5%), paid in newly minted haul tokens. The vault stays fully backed.
- Redeeming burns haul tokens and returns a pro-rata (floor-rounded) share of every component. Redeem is free and **cannot be paused**.
- There is no admin withdrawal of component inventory. `rescue` / `rescueFromHaul` can only move tokens that are **not** haul components (for example a token sent here by mistake).

## Roles and pause

- **Owner** of the factory can transfer ownership, set the pauser, set the platform recipient and fee for *new* hauls, update the component-token allowlist, and rescue non-component tokens.
- **Pauser** (plus the owner) can pause minting globally or on a single haul. A paused haul, or a global pause, also blocks USDC buys through the zapper. Redeem always works.
- Creating a haul requires every component to be on the factory allowlist.

## Zapper (testnet USDC buys)

- `mintWithUsdc` pulls Circle USDC, buys components from the testnet MockDex, mints the haul, and sends haul tokens to the caller.
- The call takes a **slippage cap** (`maxUsdc`) and a **deadline**. It reverts if the haul is unknown, minting is paused, the quote exceeds `maxUsdc`, or the deadline has passed.
- Redeem is not available through the zapper; it is always in-kind on the haul contract.
- The zapper owner cannot rescue USDC from the contract.

## Guards

- `ReentrancyGuard` on `mint`, `redeem`, and `mintWithUsdc`.
- `SafeERC20` for all token transfers and approvals (including tokens that return no data, and a force-approve for picky spenders).
- Validation on create: unique non-zero allowlisted tokens, 2–6 components, non-zero units, fee caps, horizon in `{0, 1, 3, 5}`, and name / symbol / tagline length caps (40 / 10 / 120) to match the UI.

## Tests

- Unit tests cover mint, redeem, fees, pause, allowlist, fee caps, metadata limits, rescue rules, faucet cooldown, and the USDC zap (slippage and deadline).
- Fuzz test: vault stays solvent on odd mint sizes.
- Invariant tests (256 runs, 128,000 calls): backing always covers a full redeem of supply; known holder balances sum to total supply; the vault remains solvent while minting is globally paused.

## Slither

Slither 0.11.3 was run on the core contracts (`Haul`, `HaulFactory`, `HaulZapper`, plus libraries). It reported 13 findings, **none High**: 2 Medium, 8 Low, 2 Optimization, 1 Informational.

- Medium, uninitialized-local on `Haul.Init i` in `_deploy`: false positive — every field is assigned before `new Haul(i)`.
- Medium, unused return of `MockDex.buy`: the paid amount is already bounded by the earlier quote and `maxUsdc`.
- Low: calls-in-loop over 2–6 components (intentional), reentrancy-benign on `mint` (tokens are pulled, then balances update; the function is `nonReentrant`), events after `rescue` transfers, and `block.timestamp` for the zapper deadline (intentional).
- Informational / optimization: cyclomatic complexity in create validation and array-length cache hints.

These are accepted for a testnet demo. The raw report is in `docs/slither-report.txt`.

## What this does not cover

- The mock stocks, faucet and MockDex are testnet stand-ins. They are not issuer-backed securities.
- Display prices come from Coinbase's tokenized-stock NAV (and a Yahoo last close only when NAV is unpublished). They are not an execution quote on mainnet.
- Thesis / “why” / risks text is stored off-chain and is not enforced by the contracts.
- No formal audit, no bug bounty, no mainnet deployment from this repository.

## Reporting

If you find a vulnerability in a Haul contract, please contact the maintainer via [X @hack_sometimes](https://x.com/hack_sometimes) rather than opening a public issue.
