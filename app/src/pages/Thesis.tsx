export function Thesis() {
  return (
    <article className="prose-haul mx-auto max-w-2xl space-y-5">
      <p className="label">Thesis</p>
      <h1 className="display text-5xl sm:text-6xl">A share should be something you can pack, hold, and pass on.</h1>
      <p className="text-lg leading-relaxed text-[var(--muted-foreground)]">
        Coinbase tokenized stocks on Base are real onchain claims on listed companies. What they have not had is a simple way
        to hold a point of view as one token: your own index, fully backed, that anyone can follow or leave.
      </p>
      <p>
        Haul is that token. You pick two to six stocks, freeze the weights, and mint. The vault holds the underlying tokens;
        the haul token is just a receipt. Redeeming unwraps it. There is no house, no leverage, and no pooled bet — only a
        basket you can carry in a wallet.
      </p>
      <p>
        The history you see is a backtest of those weights against listed prices, compared with SPY and Bitcoin, labelled
        honestly as history rather than a forecast. Fees are small and only charged when someone buys in: a creator fee you
        set (default half a percent) and a quarter-percent platform fee. Selling is free.
      </p>
      <p>
        Weekend prices freeze on the official feed while the tokens can still move. Haul shows you that, and on mainnet it
        will refuse to mint into a stale NAV. The point is not to be a brokerage. It is to make a programmable stock market
        feel like something you would actually want to hold.
      </p>
    </article>
  );
}
