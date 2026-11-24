import { Link } from "react-router-dom";
import { StockLogo } from "./StockLogo";
import type { HaulView } from "../lib/hauls";
import type { Backtest } from "../lib/api";
import { assetColor, feePct, pct, shortAddr, usd } from "../lib/format";
import { ProfileAvatar } from "./ProfileAvatar";

export function HaulCard({
  haul,
  backtest,
  i = 0,
}: {
  haul: HaulView;
  backtest?: Backtest | null;
  i?: number;
}) {
  const shown = haul.symbols.slice(0, 5);
  const extra = haul.symbols.length - shown.length;
  const win = backtest?.windows.find((w) => w.key === "3y") ?? backtest?.windows.at(-1);
  const cagr = backtest?.cagr?.["3y"] ?? win?.stats.cagr ?? null;
  const headline = cagr ?? win?.stats.totalReturn ?? null;
  const cagrLabel = cagr != null ? "per yr" : win ? "total" : "";
  const liveDays = haul.createdAt ? Math.max(0, Math.floor((Date.now() / 1000 - haul.createdAt) / 86400)) : 0;
  const ageLabel = !haul.createdAt || liveDays < 1 ? "New" : `${liveDays}d`;

  return (
    <Link
      to={`/h/${haul.address}`}
      className="card card-hover rise flex h-full flex-col gap-5 p-5 sm:p-6"
      style={{ "--i": Math.min(i, 8) } as React.CSSProperties}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center" aria-hidden>
          {shown.map((s) => (
            <StockLogo key={s} symbol={s} size={32} className="-mr-2 ring-2 ring-white" />
          ))}
          {extra > 0 && (
            <span className="num -mr-2 grid h-8 min-w-8 place-items-center rounded-full bg-[var(--muted)] px-1.5 text-[11px] font-semibold ring-2 ring-white">
              +{extra}
            </span>
          )}
        </div>
        <span className="badge badge-live">Live</span>
      </div>

        <div className="flex h-1.5 overflow-hidden rounded-full bg-[var(--muted)]" aria-hidden>
          {haul.symbols.map((s, i) => (
            <div key={s} className="h-full" style={{ width: `${haul.weights[i] ?? 0}%`, background: assetColor(i) }} />
          ))}
        </div>

      <div className="space-y-1.5">
        <h3 className="display text-[22px] leading-tight">{haul.name}</h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-[var(--muted-foreground)]">{haul.tagline}</p>
        <p className="num truncate text-[13px] text-[var(--muted-foreground)]">
          {haul.symbols.join(" · ")} <span className="inline-flex items-center gap-1 text-[var(--muted-foreground)]/80">· by <ProfileAvatar seed={haul.creator.toLowerCase()} name={shortAddr(haul.creator)} size="sm" /> {shortAddr(haul.creator)}</span>
        </p>
      </div>

      <div className="mt-auto flex items-end justify-between gap-4 rounded-2xl bg-[var(--muted)] px-4 py-3.5">
        <div>
          <div className="label">Backtest {win?.label ?? "3Y"}{cagrLabel ? ` · ${cagrLabel}` : ""}</div>
          <div className={`big-num mt-1.5 text-[30px] ${headline == null ? "text-[var(--muted-foreground)]" : headline >= 0 ? "text-gain" : "text-loss"}`}>
            {headline == null ? (backtest === undefined ? "…" : "New") : pct(headline, 0)}
          </div>
        </div>
        <div className="text-right">
          <div className="label">Live</div>
          <div className="num mt-1.5 text-sm font-medium">
            <span className="text-[var(--muted-foreground)]">{ageLabel}</span>
          </div>
        </div>
      </div>

      <div className="num flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] text-[var(--muted-foreground)]">
        <span>
          <span className="text-[var(--foreground)]">{haul.nav ? usd(haul.nav) : "…"}</span> NAV
        </span>
        <span>
          <span className="text-[var(--foreground)]">{haul.tvl ? usd(haul.tvl, 0) : usd(0, 0)}</span> held
        </span>
        <span>
          <span className="text-[var(--foreground)]">{haul.holders}</span> holders
        </span>
        <span>
          fee <span className="text-[var(--foreground)]">{feePct(haul.feeBps)}</span>
        </span>
        <span>
          min <span className="text-[var(--foreground)]">{usd(Number(haul.minMint) / 1e18, 0)}</span>
        </span>
      </div>
    </Link>
  );
}
