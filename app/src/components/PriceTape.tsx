import { useQuery } from "@tanstack/react-query";
import { fetchStocks, isNavStale } from "../lib/api";
import { usd } from "../lib/format";
import { StockLogo } from "./StockLogo";

const FEATURED = ["NVDAc", "AAPLc", "TSLAc", "MSFTc", "GOOGLc", "AMZNc", "METAc", "AVL", "SPYc", "NFLXc"];

export function PriceTape() {
  const q = useQuery({ queryKey: ["stocks"], queryFn: fetchStocks, staleTime: 60_000 });
  const featured = (q.data ?? []).filter((t) => FEATURED.includes(t.symbol) && t.nav_price);
  const row = featured.length ? featured : (q.data ?? []).filter((t) => t.nav_price).slice(0, 12);
  if (!row.length) return null;
  const items = [...row, ...row];
  return (
    <div className="tape" aria-hidden>
      <div className="tape-track">
        {items.map((t, i) => (
          <span key={`${t.symbol}-${i}`} className="inline-flex items-center gap-2 px-2">
            <StockLogo symbol={t.symbol} size={18} />
            <span className="font-semibold">{t.symbol}</span>
            <span className="num text-sm">{usd(t.nav_price!)}</span>
            {isNavStale(t.nav_price_updated_at) && <span className="text-[11px] text-[var(--muted-foreground)]">frozen</span>}
          </span>
        ))}
      </div>
    </div>
  );
}
