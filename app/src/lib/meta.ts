export const LIMITS = {
  name: 40,
  symbol: 10,
  tagline: 120,
  thesis: 1500,
  why: 200,
  risks: 600,
} as const;

export const HORIZONS = ["3m", "1y", "3y+"] as const;
export type Horizon = (typeof HORIZONS)[number];
export const HORIZON_LABEL: Record<Horizon, string> = {
  "3m": "3 months",
  "1y": "1 year",
  "3y+": "3 years +",
};

export function horizonOnChain(h: Horizon): 0 | 1 | 3 {
  if (h === "3m") return 0;
  if (h === "1y") return 1;
  return 3;
}

export type HaulMeta = {
  address: string;
  name: string;
  symbol: string;
  tagline: string;
  thesis: string;
  risks: string;
  why: Record<string, string>;
  horizon: Horizon;
  updatedAt: string;
};

export async function fetchMeta(address: string): Promise<HaulMeta | null> {
  const r = await fetch(`/api/meta/${address}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("Failed to load thesis");
  return r.json();
}

export async function saveMeta(meta: Omit<HaulMeta, "updatedAt"> & { updatedAt?: string }): Promise<HaulMeta> {
  const r = await fetch(`/api/meta/${meta.address}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(meta),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Failed to save thesis");
  return j as HaulMeta;
}
