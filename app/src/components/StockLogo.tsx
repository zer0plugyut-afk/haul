import { iconSrc } from "../lib/api";

export function StockLogo({ symbol, size = 28, className = "" }: { symbol: string; size?: number; className?: string }) {
  return (
    <img
      src={iconSrc(symbol)}
      alt=""
      width={size}
      height={size}
      className={`rounded-full bg-white ring-1 ring-[var(--border)] ${className}`}
      loading="lazy"
    />
  );
}
