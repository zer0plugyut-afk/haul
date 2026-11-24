import { Link, useParams } from "react-router-dom";
import { isAddress } from "viem";
import { backtestReturn, feesEarnedUsd, useHauls } from "../lib/useHauls";
import { compact, pct, shortAddr, usd } from "../lib/format";
import { StockLogo } from "../components/StockLogo";
import { useAddresses } from "../lib/net";
import { ProfileAvatar } from "../components/ProfileAvatar";

export function Creator() {
  const { explorer, network } = useAddresses();
  const { address } = useParams();
  const creator = address && isAddress(address) ? (address as `0x${string}`) : undefined;
  const { views, bts, loading } = useHauls();
  if (!creator) return <p>Not found.</p>;
  const mine = views.filter((v) => v.creator.toLowerCase() === creator.toLowerCase());
  const fees = mine.reduce((s, v) => s + feesEarnedUsd(v), 0);
  const tvl = mine.reduce((s, v) => s + v.tvl, 0);
  const perfs = mine.map((v) => backtestReturn(bts[v.address])).filter((n): n is number => n != null);
  const avg = perfs.length ? perfs.reduce((a, b) => a + b, 0) / perfs.length : null;

  return (
    <div className="space-y-8">
      <div>
        <p className="label">
          <Link to="/creators" className="hover:underline">
            Leaderboard
          </Link>
        </p>
        <h1 className="display mt-2 flex flex-wrap items-center gap-3 break-all text-[clamp(28px,5vw,52px)]">
          <ProfileAvatar seed={creator.toLowerCase()} name={shortAddr(creator)} size="lg" />
          {shortAddr(creator)}
        </h1>
        <p className="fine mt-2">
          <a className="text-[var(--accent-fg)] hover:underline" href={`${explorer}/address/${creator}`} target="_blank" rel="noreferrer">
            {network === "mainnet" ? "Base address" : "Sepolia address"}
          </a>
        </p>
      </div>
      <dl className="stat-grid grid-cols-2 sm:grid-cols-4">
        <div>
          <dt className="label">Hauls</dt>
          <dd className="num mt-1.5 text-sm">{loading && !mine.length ? "—" : mine.length}</dd>
        </div>
        <div>
          <dt className="label">Performance</dt>
          <dd className="num mt-1.5 text-sm">{avg == null ? "—" : pct(avg)}</dd>
        </div>
        <div>
          <dt className="label">Fees earned</dt>
          <dd className="num mt-1.5 text-sm">{fees ? usd(fees, 0) : "—"}</dd>
        </div>
        <div>
          <dt className="label">Held</dt>
          <dd className="num mt-1.5 text-sm">{tvl ? compact(tvl) : "—"}</dd>
        </div>
      </dl>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="text-left text-[var(--muted-foreground)]">
            <tr className="border-b border-[var(--border)]">
              <th className="px-4 py-3 font-medium">Haul</th>
              <th className="px-4 py-3 font-medium">Performance</th>
              <th className="px-4 py-3 font-medium">Fees</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">Held</th>
            </tr>
          </thead>
          <tbody>
            {mine.map((v) => (
              <tr key={v.address} className="border-b border-[var(--border)] last:border-0">
                <td className="px-4 py-3">
                  <Link to={`/h/${v.address}`} className="inline-flex items-center gap-2 font-medium hover:underline">
                    <span className="flex">
                      {v.symbols.slice(0, 3).map((s) => (
                        <StockLogo key={s} symbol={s} size={20} className="-mr-1 ring-1 ring-[var(--background)]" />
                      ))}
                    </span>
                    {v.name}
                    <span className="fine font-normal">{v.symbol}</span>
                  </Link>
                </td>
                <td className="num px-4 py-3">{backtestReturn(bts[v.address]) == null ? "—" : pct(backtestReturn(bts[v.address])!)}</td>
                <td className="num px-4 py-3">{feesEarnedUsd(v) ? usd(feesEarnedUsd(v), 0) : "—"}</td>
                <td className="num hidden px-4 py-3 md:table-cell">{v.tvl ? compact(v.tvl) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!loading && !mine.length && <p className="fine">This address has not published a haul on the current factory.</p>}
    </div>
  );
}
