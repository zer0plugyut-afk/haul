import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { privateKeyToAccount } from "viem/accounts";
import { isAddress } from "viem";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const META_SEED = path.join(__dirname, "data", "haul-meta");
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const CACHE_DIR = process.env.DATA_DIR ? path.join(DATA_DIR, "cache") : path.join(ROOT, ".cache");
const META_DIR = process.env.DATA_DIR ? path.join(DATA_DIR, "haul-meta") : META_SEED;
fs.mkdirSync(CACHE_DIR, { recursive: true });
fs.mkdirSync(META_DIR, { recursive: true });
if (META_DIR !== META_SEED && fs.existsSync(META_SEED)) {
  for (const name of fs.readdirSync(META_SEED)) {
    const src = path.join(META_SEED, name);
    const dest = path.join(META_DIR, name);
    if (fs.statSync(src).isFile() && !fs.existsSync(dest)) fs.copyFileSync(src, dest);
  }
}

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


// When Coinbase omits nav_price, fill a last close from Yahoo for known underlyings so the UI can still show a price.
// Labelled nav_source=yahoo — not a Chainlink NAV.
const YAHOO_UNDERLYINGS = new Set(["AAPL","NVDA","TSLA","MSFT","GOOGL","AMZN","META","MSTR","HOOD","CRCL","INTC","AMD","NFLX","PLTR","ORCL","CRWD","JPM","SOFI","AVGO","XOM","ANET","APP","BMNR","CRM","GTLB","LRCX","QCOM","AMC","DJT","RDDT","CMG","CVNA","LULU","RIVN","JNJ","MRK","UNH","MNST","BAC","PYPL","LUV","RKLB","VRT","MP","VST"]);

async function enrichNav(tokens) {
  const cached = cacheGet("stocks-enriched", 10 * 60 * 1000);
  if (cached) return cached;
  const out = tokens.map((t) => ({ ...t }));
  await Promise.all(
    out.map(async (t) => {
      if (t.nav_price) {
        t.nav_source = "chainlink";
        return;
      }
      const u = t.symbol?.endsWith("c") ? t.symbol.slice(0, -1) : t.symbol;
      if (!YAHOO_UNDERLYINGS.has(u)) return;
      try {
        const bars = await yahoo(u);
        const last = [...(bars || [])].reverse().find((b) => b.close > 0);
        if (last) {
          t.nav_price = last.close;
          t.nav_source = "yahoo";
        }
      } catch {
        /* leave missing */
      }
    }),
  );
  return cacheSet("stocks-enriched", out);
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "haul" });
});

app.get("/api/stocks", async (_req, res) => {
  try {
    const tokens = await enrichNav(await allStocks());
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


const META_LIMITS = { name: 40, symbol: 10, tagline: 120, thesis: 1500, why: 200, risks: 600 };
const META_HORIZONS = new Set(["3m", "1y", "3y+"]);

function metaPath(address) {
  const a = String(address || "").toLowerCase();
  if (!/^0x[a-f0-9]{40}$/.test(a)) return null;
  return path.join(META_DIR, `${a}.json`);
}

function clip(s, max) {
  return String(s ?? "").trim();
}

function readMetaBody(body, address) {
  const name = clip(body.name, META_LIMITS.name);
  const symbol = clip(body.symbol, META_LIMITS.symbol).toUpperCase();
  const tagline = clip(body.tagline, META_LIMITS.tagline);
  const thesis = clip(body.thesis, META_LIMITS.thesis);
  const risks = clip(body.risks, META_LIMITS.risks);
  const horizon = String(body.horizon || "");
  const whyIn = body.why && typeof body.why === "object" ? body.why : {};
  const why = {};
  for (const [k, v] of Object.entries(whyIn)) {
    const key = String(k).slice(0, 16);
    why[key] = clip(v, META_LIMITS.why);
    if (!why[key]) return { error: `Say why ${key} is in.` };
    if (why[key].length > META_LIMITS.why) return { error: `Why ${key}: ${META_LIMITS.why} characters max.` };
  }
  if (!name) return { error: "Name is required." };
  if (name.length > META_LIMITS.name) return { error: `Name: ${META_LIMITS.name} characters max.` };
  if (!symbol) return { error: "Symbol is required." };
  if (symbol.length > META_LIMITS.symbol) return { error: `Symbol: ${META_LIMITS.symbol} characters max.` };
  if (!tagline) return { error: "Tagline is required." };
  if (tagline.length > META_LIMITS.tagline) return { error: `Tagline: ${META_LIMITS.tagline} characters max.` };
  if (!thesis) return { error: "Thesis is required." };
  if (thesis.length > META_LIMITS.thesis) return { error: `Thesis: ${META_LIMITS.thesis} characters max.` };
  if (!risks) return { error: "Risks are required." };
  if (risks.length > META_LIMITS.risks) return { error: `Risks: ${META_LIMITS.risks} characters max.` };
  if (!META_HORIZONS.has(horizon)) return { error: "Pick a time horizon." };
  if (!Object.keys(why).length) return { error: "Add a why for each asset." };
  return {
    address,
    name,
    symbol,
    tagline,
    thesis,
    risks,
    why,
    horizon,
    updatedAt: new Date().toISOString(),
  };
}

app.get("/api/meta/:address", (req, res) => {
  const p = metaPath(req.params.address);
  if (!p) return res.status(400).json({ error: "Invalid address" });
  if (!fs.existsSync(p)) return res.status(404).json({ error: "Not found" });
  res.set("Cache-Control", "public, max-age=30");
  res.json(JSON.parse(fs.readFileSync(p, "utf8")));
});

app.post("/api/meta/:address", (req, res) => {
  const p = metaPath(req.params.address);
  if (!p) return res.status(400).json({ error: "Invalid address" });
  if (fs.existsSync(p)) return res.status(409).json({ error: "Thesis already saved for this haul." });
  const meta = readMetaBody(req.body || {}, path.basename(p, ".json"));
  if (meta.error) return res.status(400).json({ error: meta.error });
  fs.writeFileSync(p, JSON.stringify(meta, null, 2));
  res.status(201).json(meta);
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


const BLOCKED_COUNTRIES = new Set(["US", "GU", "MP", "PR", "VI", "AS", "UM", "CU", "IR", "KP", "SY"]);
const BLOCKED_UA_REGIONS = new Set(["43", "40", "14", "09"]);
const APPROVAL_TTL = 15 * 60;
const REGION_MSG = "Not available in your region";

function headerCountry(req) {
  const c = String(req.headers["cf-ipcountry"] || req.headers["x-vercel-ip-country"] || req.headers["x-country-code"] || "").trim().toUpperCase();
  const r = String(req.headers["cf-region-code"] || req.headers["x-vercel-ip-country-region"] || "").trim().toUpperCase();
  return { country: c || null, region: r || null };
}

function clientIp(req) {
  const xff = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const ip = xff || req.socket?.remoteAddress || "";
  return ip.replace(/^::ffff:/, "");
}

async function lookupPlace(ip) {
  if (!ip || ip === "127.0.0.1" || ip === "::1") return { country: null, region: null };
  try {
    const r = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,countryCode,region`);
    if (!r.ok) return { country: null, region: null };
    const j = await r.json();
    if (j.status !== "success") return { country: null, region: null };
    return { country: String(j.countryCode || "").toUpperCase() || null, region: String(j.region || "").toUpperCase() || null };
  } catch {
    return { country: null, region: null };
  }
}

function placeAllowed(country, region) {
  if (process.env.HAUL_DEV_COUNTRY) {
    country = String(process.env.HAUL_DEV_COUNTRY).trim().toUpperCase();
    region = String(process.env.HAUL_DEV_REGION || region || "").trim().toUpperCase();
  }
  if (!country || !/^[A-Z]{2}$/.test(country) || country[0] === "X" || country === "AA" || country === "ZZ") return false;
  if (BLOCKED_COUNTRIES.has(country)) return false;
  if (country === "UA") {
    const code = /^(?:UA-)?([0-9]{2})$/.exec(region || "")?.[1];
    if (!code) return false;
    if (BLOCKED_UA_REGIONS.has(code)) return false;
  }
  return true;
}

function approverAccount() {
  const raw = String(process.env.APPROVER_KEY || "").trim();
  if (!raw) return null;
  const key = (raw.startsWith("0x") ? raw : `0x${raw}`);
  return privateKeyToAccount(/** @type {`0x${string}`} */ (key));
}

app.post("/api/approval", async (req, res) => {
  try {
    const buyer = String(req.body?.buyer || "");
    const haul = String(req.body?.haul || "");
    if (!isAddress(buyer) || !isAddress(haul)) return res.status(400).json({ error: "Invalid address" });
    if (req.body?.declaration !== true) return res.status(403).json({ error: REGION_MSG });
    let { country, region } = headerCountry(req);
    if (!country) {
      const looked = await lookupPlace(clientIp(req));
      country = looked.country;
      region = region || looked.region;
    }
    if (!placeAllowed(country, region)) return res.status(403).json({ error: REGION_MSG });
    const account = approverAccount();
    const requested = Number(req.body?.chainId || process.env.CHAIN_ID || 84532);
    const chainId = requested === 8453 ? 8453 : Number(process.env.CHAIN_ID || 84532);
    const zapper = chainId === 8453 ? process.env.MAINNET_ZAPPER_ADDRESS : process.env.ZAPPER_ADDRESS;
    if (!account || !zapper || !isAddress(zapper)) return res.status(503).json({ error: "Approvals are not configured." });
    const deadline = BigInt(Math.floor(Date.now() / 1000) + APPROVAL_TTL);
    const signature = await account.signTypedData({
      domain: { name: "HaulZapper", version: "1", chainId, verifyingContract: /** @type {`0x${string}`} */ (zapper) },
      types: { MintApproval: [
        { name: "buyer", type: "address" },
        { name: "haul", type: "address" },
        { name: "deadline", type: "uint256" },
      ] },
      primaryType: "MintApproval",
      message: { buyer, haul, deadline },
    });
    res.json({ buyer, haul, deadline: deadline.toString(), signature, approver: account.address });
  } catch {
    res.status(500).json({ error: "Could not issue an approval." });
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
