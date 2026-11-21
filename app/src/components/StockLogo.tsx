import { useState } from "react";
import { iconSrc } from "../lib/api";
import { MOCKS, USDC_MAINNET, USDC_SEPOLIA, mockOf, type MockSymbol } from "../contracts";

function isUsdc(symbol?: string, address?: string) {
  const sym = (symbol || "").toUpperCase();
  const addr = address?.toLowerCase();
  return sym === "USDC" || addr === USDC_SEPOLIA.toLowerCase() || addr === USDC_MAINNET.toLowerCase();
}

function hueOf(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h % 360;
}

function initials(label: string) {
  const t = label.replace(/^0x/i, "").replace(/[^A-Za-z0-9]/g, "");
  return (t.slice(0, 2) || "?").toUpperCase();
}

/** Deterministic fallback / haul avatar. */
export function TokenAvatar({
  seed,
  label,
  size = 28,
  className = "",
}: {
  seed: string;
  label?: string;
  size?: number;
  className?: string;
}) {
  const hue = hueOf(seed || label || "?");
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-1 ring-[var(--border)] ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(9, Math.round(size * 0.36)),
        background: `hsl(${hue} 62% 44%)`,
      }}
    >
      {initials(label || seed)}
    </span>
  );
}

export function UsdcLogo({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={`shrink-0 rounded-full ring-1 ring-[var(--border)] ${className}`}
      aria-hidden
    >
      <circle cx="16" cy="16" r="16" fill="#2775CA" />
      <path
        fill="#fff"
        d="M16.15 6.4c-5.3 0-8.7 2.65-8.7 2.65l.7 2.2s2.85-2.15 7.95-2.15c2.95 0 4.85 1.15 4.85 3.15 0 2.25-2.2 3.05-4.55 3.7-3.1.85-7.1 1.9-7.1 6.1 0 3.55 2.95 5.7 7.05 5.7 5.05 0 8.35-2.7 8.35-2.7l-.7-2.2s-2.75 2.2-7.6 2.2c-2.7 0-4.45-1.2-4.45-3.2 0-2.2 2.05-3 4.5-3.7 3.15-.9 7.15-2.15 7.15-6.15 0-3.7-3.15-5.6-7.45-5.6Z"
      />
    </svg>
  );
}

export function TokenLogo({
  symbol,
  address,
  size = 28,
  className = "",
}: {
  symbol?: string;
  address?: string;
  size?: number;
  className?: string;
}) {
  const mock = address ? mockOf(address) : undefined;
  const sym = (symbol || mock?.symbol || "").trim();
  const [broken, setBroken] = useState(false);
  const known = Boolean(sym && (sym in MOCKS || mock));
  const stockSym = (mock?.symbol || (known ? sym : "")) as MockSymbol | "";

  if (isUsdc(sym, address)) return <UsdcLogo size={size} className={className} />;
  if (stockSym && !broken) {
    return (
      <img
        src={iconSrc(stockSym)}
        alt=""
        width={size}
        height={size}
        className={`shrink-0 rounded-full bg-white object-cover ring-1 ring-[var(--border)] ${className}`}
        loading="lazy"
        onError={() => setBroken(true)}
      />
    );
  }
  return <TokenAvatar seed={address || sym || "haul"} label={sym || address} size={size} className={className} />;
}

/** Official Coinbase B20 icon for a stock symbol, with a generated fallback. */
export function StockLogo({ symbol, size = 28, className = "" }: { symbol: string; size?: number; className?: string }) {
  return <TokenLogo symbol={symbol} size={size} className={className} />;
}
