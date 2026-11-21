export function usd(n: number, d = n >= 1000 ? 0 : n >= 100 ? 1 : 2): string {
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: d, minimumFractionDigits: d });
}

export function pct(n: number | null | undefined, digits = 1, signed = true): string {
  if (n == null || !Number.isFinite(n)) return "—";
  const v = (n * 100).toFixed(digits);
  if (!signed) return `${v}%`;
  return `${n > 0 ? "+" : ""}${v}%`;
}

export function tone(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n) || n === 0) return "";
  return n > 0 ? "text-gain" : "text-loss";
}

export function compact(n: number): string {
  if (!Number.isFinite(n)) return "—";
  return Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function shortAddr(a?: string): string {
  if (!a) return "—";
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

export function feePct(bps: number): string {
  return `${(bps / 100).toFixed(bps % 100 === 0 ? 1 : 2).replace(/\.0$/, ".0")}%`.replace(/(\.\d)0%$/, "$1%");
}

export function horizonLabel(years: number, ui?: "3m" | "1y" | "3y+"): string {
  if (ui === "3m") return "3 months";
  if (ui === "1y") return "1 year";
  if (ui === "3y+") return "3 years +";
  if (years === 0) return "3 months";
  return years ? `${years}Y` : "—";
}

export const PALETTE = ["#0052FF", "#7c3aed", "#0f9d58", "#ea4335", "#f9ab00", "#00acc1", "#5f6368"];

export function assetColor(i: number): string {
  return PALETTE[i % PALETTE.length]!;
}
