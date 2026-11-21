# Haul

Your own index of Coinbase tokenized stocks on Base. Pick two to six stocks, set the weights, and mint a **haul** — an ERC-20 basket token fully backed by the underlying shares locked in its vault. Anyone can mint into an existing haul. Redeeming burns your haul tokens and returns your share of each stock. There is no house and no pooled bets.

Built for Base's [Stocks Maxxing](https://www.base.org/stocksmaxxing) contest (Track 3: Programmable Stock Markets).

## How mint and redeem work

1. You pick stocks and weights (for example 50% NVDAc, 30% AAPLc, 20% TSLAc) and a name.
2. The factory deploys a Haul token whose mix is frozen: each haul token is always backed by a fixed number of units of each component.
3. **Mint:** you deposit those exact component amounts (approve each token, then call `mint`). A 0.5% creator fee and a 0.25% platform fee are paid in newly minted haul tokens; you receive the rest. The vault stays fully backed. Selling / redeeming is free.
4. **Redeem:** you burn haul tokens and receive your pro-rata share of every underlying stock, back in your wallet.

Minting can be paused (for example when the official NAV is stale over a weekend). Redeem is never paused. Neither the factory nor its owner can withdraw user funds.

## Contracts (Base Sepolia)

See [`deployments/base-sepolia.md`](deployments/base-sepolia.md) after deploy. Mocks are testnet stand-ins, not issuer-backed securities.

## App

The app lives in `app/`. It uses live mainnet prices and history for display, while the contracts on Sepolia handle mint and redeem against the mocks.

```bash
cd app && npm install && npm run dev
```
