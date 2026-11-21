import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const CACHE_DIR = path.join(ROOT, ".cache");
fs.mkdirSync(CACHE_DIR, { recursive: true });

const PORT = Number(process.env.PORT || 4174);
const STOCKS_URL = "https://api.coinbase.com/v1/tokenized-stocks";
const YAHOO = ["https://query1.finance.yahoo.com", "https://query2.finance.yahoo.com"];
const UA = "Mozilla/5.0 (compatible; Haul/0.1; +https://github.com/zer0plugyut-afk/haul)";

const mem = new Map();

function cacheGet(key, ttlMs) {
  const hit = mem.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value;
  return null;
}
function cacheSet(key, value) {
  mem.set(key, { at: Date.now(), value });
  return value;
}

async function getJson(url, headers = {}) {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json", ...headers } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function allStocks() {
  const cached = cacheGet("stocks", 10 * 60 * 1000);
  if (cached) return cached;
  const tokens = [];
  let pageToken = "";
  for (let i = 0; i < 12; i++) {
    const url = new URL(STOCKS_URL);
    url.searchParams.set("page_size", "500");
    if (pageToken) url.searchParams.set("page_token", pageToken);
    const data = await getJson(url.toString());
    tokens.push(...(data.tokens || []));
    pageToken = data.next_page_token || "";
    if (!pageToken) break;
  }
  return cacheSet("stocks", tokens);
}

function nyDate(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

function readDisk(ticker) {
  const p = path.join(CACHE_DIR, `${ticker.replace(/[^A-Z0-9._-]/gi, "_")}.json`);
  try {
    const j = JSON.parse(fs.readFileSync(p, "utf8"));
    if (Date.now() - j.at < 6 * 60 * 60 * 1000) return j.bars;
  } catch {}
  return null;
}
function writeDisk(ticker, bars) {
  const p = path.join(CACHE_DIR, `${ticker.replace(/[^A-Z0-9._-]/gi, "_")}.json`);
  fs.writeFileSync(p, JSON.stringify({ at: Date.now(), bars }));
}

async function yahoo(ticker, from = "2015-01-01") {
  const disk = readDisk(ticker);
  if (disk?.length) return disk;
  const p1 = Math.floor(Date.parse(from) / 1000);
  const p2 = Math.floor(Date.now() / 1000);
  const pathQ = `/v8/finance/chart/${encodeURIComponent(ticker)}?period1=${p1}&period2=${p2}&interval=1d&events=split`;
  let lastErr;
  for (const base of YAHOO) {
    try {
      const r = await getJson(base + pathQ, { "User-Agent": "Mozilla/5.0" });
      const res = r.chart?.result?.[0];
      if (!res?.timestamp) continue;
      const closes = res.indicators.quote[0].close;
      const bars = [];
      const seen = new Set();
      for (let i = 0; i < res.timestamp.length; i++) {
        const close = closes[i];
        if (close == null || !Number.isFinite(close) || close <= 0) continue;
        const date = nyDate(res.timestamp[i] * 1000);
        if (seen.has(date)) continue;
        seen.add(date);
        bars.push({ date, close });
      }
      writeDisk(ticker, bars);
      return bars;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error(`no history for ${ticker}`);
}

// ---- backtest (buy-and-hold / monthly rebalance, $1,000 start) ----
function mean(xs) {
  return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0;
}
function stdev(xs) {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
}
function returns(v) {
  return v.slice(1).map((x, i) => x / v[i] - 1);
}
function maxDrawdown(v) {
  let peak = -Infinity;
  let mdd = 0;
  for (const x of v) {
    peak = Math.max(peak, x);
    mdd = Math.min(mdd, x / peak - 1);
  }
  return mdd;
}
function addYears(d, y) {
  const t = new Date(d + "T00:00:00Z");
  t.setUTCFullYear(t.getUTCFullYear() - y);
  return t.toISOString().slice(0, 10);
}
function daysBetween(a, b) {
  return (Date.parse(b) - Date.parse(a)) / 86_400_000;
}
function computeStats(dates, v, ann = 252) {
  const r = returns(v);
  const days = daysBetween(dates[0], dates[dates.length - 1]);
  const totalReturn = v[v.length - 1] / v[0] - 1;
  const vol = stdev(r) * Math.sqrt(ann);
  return {
    totalReturn,
    cagr: days >= 360 ? (1 + totalReturn) ** (365.25 / days) - 1 : null,
    maxDrawdown: maxDrawdown(v),
    volatility: vol,
    sharpe: vol > 0 && days >= 90 ? (mean(r) * ann) / vol : null,
    days: Math.round(days),
  };
}
function simulate(weights, prices, dates, mode, initial = 1000) {
  const n = dates.length;
  const out = new Array(n);
  let units = weights.map((w, i) => (w * initial) / prices[i][0]);
  for (let t = 0; t < n; t++) {
    if (mode === "monthly" && t > 0 && dates[t].slice(0, 7) !== dates[t - 1].slice(0, 7)) {
      const v = units.reduce((s, u, i) => s + u * prices[i][t - 1], 0);
      units = weights.map((w, i) => (w * v) / prices[i][t - 1]);
    }
    out[t] = units.reduce((s, u, i) => s + u * prices[i][t], 0);
  }
  return out;
}
function calendar(seriesMap, from, end) {
  const set = new Set();
  for (const s of seriesMap.values()) {
    for (const d of s.keys()) if (d >= from && d <= end) set.add(d);
  }
  return [...set].sort();
}
function priceMatrix(tickers, seriesMap, dates) {
  return tickers.map((ticker) => {
    const s = seriesMap.get(ticker);
    const sorted = [...s.keys()].sort();
    let j = 0;
    let last = NaN;
    return dates.map((d) => {
      while (j < sorted.length && sorted[j] <= d) last = s.get(sorted[j++]);
      return last;
    });
  });
}

async function runBacktest(holdings) {
  const tickers = [...new Set([...holdings.map((h) => h.ticker), "SPY", "BTC-USD"])];
  const seriesMap = new Map();
  const errors = {};
  await Promise.all(
    tickers.map(async (t) => {
      try {
        const bars = await yahoo(t);
        seriesMap.set(t, new Map(bars.map((b) => [b.date, b.close])));
      } catch (e) {
        errors[t] = String(e.message || e);
      }
    }),
  );
  const missing = holdings.find((h) => !seriesMap.get(h.ticker)?.size);
  if (missing) return { error: `No price history for ${missing.ticker}`, errors };

  const wsum = holdings.reduce((s, h) => s + h.weight, 0);
  if (Math.abs(wsum - 1) > 1e-6) return { error: `Weights sum to ${wsum}, expected 1` };

  const firsts = holdings.map((h) => ({
    ticker: h.ticker,
    since: [...seriesMap.get(h.ticker).keys()].sort()[0],
  }));
  const latestStart = firsts.reduce((a, b) => (b.since > a.since ? b : a));
  const allDates = calendar(
    new Map(holdings.map((h) => [h.ticker, seriesMap.get(h.ticker)])),
    "1900-01-01",
    "9999-12-31",
  );
  const end = allDates[allDates.length - 1];
  const floor = addYears(end, 5);
  const start = latestStart.since > floor ? latestStart.since : floor;
  const dates = allDates.filter((d) => d >= start);
  if (dates.length < 30) return { error: `Not enough shared history (${dates.length} days since ${start})` };

  const prices = priceMatrix(
    holdings.map((h) => h.ticker),
    seriesMap,
    dates,
  );
  const w = holdings.map((h) => h.weight);
  const valueHold = simulate(w, prices, dates, "hold");
  const valueMonthly = simulate(w, prices, dates, "monthly");

  const windows = [];
  for (const [key, years, label] of [
    ["1y", 1, "1Y"],
    ["3y", 3, "3Y"],
    ["5y", 5, "5Y"],
  ]) {
    const ws = addYears(end, years);
    if (ws < start) continue;
    const wd = dates.filter((d) => d >= ws);
    const off = dates.length - wd.length;
    const wp = prices.map((row) => row.slice(off));
    const hold = simulate(w, wp, wd, "hold");
    const monthly = simulate(w, wp, wd, "monthly");
    const sliceSeries = (ticker) => {
      const s = seriesMap.get(ticker);
      if (!s?.size || [...s.keys()].sort()[0] > wd[0]) return null;
      const [row] = priceMatrix([ticker], seriesMap, wd);
      return row.map((p) => (p / row[0]) * 1000);
    };
    const assets = {};
    holdings.forEach((h, i) => {
      assets[h.ticker] = wp[i].map((p) => (p / wp[i][0]) * 100);
    });
    const contributions = {};
    const last = wd.length - 1;
    holdings.forEach((h, i) => {
      contributions[h.ticker] = h.weight * (wp[i][last] / wp[i][0] - 1);
    });
    windows.push({
      key,
      label,
      start: wd[0],
      end: wd[wd.length - 1],
      times: wd,
      value: hold,
      monthly,
      spy: sliceSeries("SPY"),
      btc: sliceSeries("BTC-USD"),
      assets,
      contributions,
      stats: computeStats(wd, hold),
    });
  }

  const cagr = {};
  for (const wdw of windows) cagr[wdw.key] = wdw.stats.cagr;

  return {
    start: dates[0],
    end,
    limitedBy: latestStart.since > floor ? latestStart : null,
    windows,
    cagr,
    assetIds: holdings.map((h) => h.ticker),
  };
}

const app = express();
app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "haul" });
});

app.get("/api/stocks", async (_req, res) => {
  try {
    const tokens = await allStocks();
    res.set("Cache-Control", "public, max-age=60");
    res.json({ tokens, count: tokens.length });
  } catch (e) {
    res.status(502).json({ error: String(e.message || e) });
  }
});

app.get("/api/history", async (req, res) => {
  const tickers = String(req.query.tickers || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 12);
  if (!tickers.length) return res.status(400).json({ error: "tickers required" });
  try {
    const series = {};
    const errors = {};
    await Promise.all(
      tickers.map(async (t) => {
        try {
          series[t] = await yahoo(t);
        } catch (e) {
          errors[t] = String(e.message || e);
        }
      }),
    );
    res.set("Cache-Control", "public, max-age=300");
    res.json({ series, errors });
  } catch (e) {
    res.status(502).json({ error: String(e.message || e) });
  }
});

app.get("/api/backtest", async (req, res) => {
  // holdings=NVDA:0.5,AAPL:0.3,TSLA:0.2  (underlying tickers, no c suffix)
  const raw = String(req.query.holdings || "");
  const holdings = raw
    .split(",")
    .map((part) => {
      const [ticker, w] = part.split(":");
      return { ticker: (ticker || "").trim().toUpperCase(), weight: Number(w) };
    })
    .filter((h) => h.ticker && h.weight > 0);
  if (holdings.length < 2) return res.status(400).json({ error: "Need at least two holdings" });
  try {
    const result = await runBacktest(holdings);
    res.set("Cache-Control", "public, max-age=300");
    res.json(result);
  } catch (e) {
    res.status(502).json({ error: String(e.message || e) });
  }
});

app.get("/api/icon", async (req, res) => {
  const symbol = String(req.query.symbol || "").replace(/[^A-Za-z0-9.]/g, "");
  if (!symbol) return res.status(400).end();
  try {
    const url = `https://api.coinbase.com/v1/tokenized-stocks/images/${symbol}`;
    const r = await fetch(url, { redirect: "follow", headers: { "User-Agent": UA } });
    if (!r.ok) return res.status(r.status).end();
    const ct = r.headers.get("content-type") || "image/png";
    res.set("Content-Type", ct);
    res.set("Cache-Control", "public, max-age=86400");
    const buf = Buffer.from(await r.arrayBuffer());
    res.end(buf);
  } catch {
    res.status(502).end();
  }
});

if (process.env.NODE_ENV === "production") {
  app.use(express.static(DIST));
  app.get(/.*/, (_req, res) => {
    res.sendFile(path.join(DIST, "index.html"));
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`haul api on :${PORT}`);
});
