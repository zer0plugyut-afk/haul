import { Link } from "react-router-dom";
import { useMemo } from "react";
import { backtestReturn, feesEarnedUsd, useHauls } from "../lib/useHauls";
import { compact, pct, shortAddr, usd } from "../lib/format";
import { ProfileAvatar } from "../components/ProfileAvatar";

type Row = {
  creator: `0x${string}`;
  hauls: number;
  tvl: number;
  fees: number;
  perf: number | null;
};

export function Creators() {
  const { views, bts, loading } = useHauls();
  const rows = useMemo(() => {
    const map = new Map<string, Row>();
    for (const v of views) {
      const cur = map.get(v.creator.toLowerCase()) ?? {
        creator: v.creator,
        hauls: 0,
        tvl: 0,
        fees: 0,
        perf: null as number | null,
      };
      cur.hauls += 1;
      cur.tvl += v.tvl;
      cur.fees += feesEarnedUsd(v);
      const r = backtestReturn(bts[v.address]);
      if (r != null) cur.perf = cur.perf == null ? r : (cur.perf * (cur.hauls - 1) + r) / cur.hauls;
      map.set(v.creator.toLowerCase(), cur);
    }
    return [...map.values()].sort((a, b) => {
      const pa = a.perf ?? -Infinity;
      const pb = b.perf ?? -Infinity;
      return pb - pa || b.fees - a.fees || b.tvl - a.tvl;
    });
  }, [views, bts]);

  return (
    <div className="space-y-8">
      <div>
        <p className="label">Creators</p>
        <h1 className="display mt-2 text-[clamp(36px,6vw,64px)]">Leaderboard</h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--muted-foreground)]">
          Ranked by historical backtest performance of each creator&apos;s hauls, then by estimated creator fees
          earned on mints. Performance is a backtest, not a live return.
        </p>
      </div>
      {loading && !rows.length ? <p className="fine">Loading creators…</p> : null}
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="text-left text-[var(--muted-foreground)]">
            <tr className="border-b border-[var(--border)]">
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">Creator</th>
              <th className="px-4 py-3 font-medium">Hauls</th>
              <th className="px-4 py-3 font-medium">Performance</th>
              <th className="px-4 py-3 font-medium">Fees earned</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">Held</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.creator} className="border-b border-[var(--border)] last:border-0">
                <td className="num px-4 py-3 text-[var(--muted-foreground)]">{i + 1}</td>
                <td className="px-4 py-3">
                  <Link className="inline-flex items-center gap-2 font-medium text-[var(--accent-fg)] hover:underline" to={`/creators/${r.creator}`}>
                    <ProfileAvatar seed={r.creator.toLowerCase()} name={shortAddr(r.creator)} size="sm" />
                    {shortAddr(r.creator)}
                  </Link>
                </td>
                <td className="num px-4 py-3">{r.hauls}</td>
                <td className="num px-4 py-3">{r.perf == null ? "—" : pct(r.perf)}</td>
                <td className="num px-4 py-3">{r.fees ? usd(r.fees, 0) : "—"}</td>
                <td className="num hidden px-4 py-3 md:table-cell">{r.tvl ? compact(r.tvl) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fine">Fees are estimated as the creator fee on minted supply, valued at the current NAV. Not an on-chain accounting of withdrawals.</p>
    </div>
  );
}
