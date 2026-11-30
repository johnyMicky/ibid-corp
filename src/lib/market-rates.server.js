// Server-only market data. Three keyless providers are tried in order so a
// single provider outage, rate limit or geo block never leaves the calculator
// without a price. A successful response is cached for 60 seconds, and the last
// good response is kept indefinitely so a stale quote can still be shown with a
// warning instead of "unavailable". No price is ever invented.
import { ASSET_CODES } from "@/lib/crypto-assets";

const TTL_MS = 60 * 1000;
const TIMEOUT_MS = 7000;
const UA = "IBID-CORPResearch/1.0 (research valuation)";

// CoinGecko asset identifiers.
const COINGECKO_IDS = { BTC: "bitcoin", ETH: "ethereum", USDT: "tether" };

const decimalsFor = (code) => (code === "USDT" ? 2 : 8);
const round = (value, places = 2) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  const factor = 10 ** places;
  return Math.round(number * factor) / factor;
};

async function getJson(url) {
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": UA },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/* ------------------------------------------------------------------ providers */

const PROVIDERS = [
  {
    name: "CoinGecko",
    async run() {
      const json = await getJson(
        "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=usd,eur,gbp&include_last_updated_at=true",
      );
      const usd = {};
      const eur = {};
      const gbp = {};
      let lastUpdated = 0;
      for (const code of ASSET_CODES) {
        const quote = json?.[COINGECKO_IDS[code]] || {};
        usd[code] = Number(quote.usd) || 0;
        eur[code] = Number(quote.eur) || 0;
        gbp[code] = Number(quote.gbp) || 0;
        lastUpdated = Math.max(lastUpdated, Number(quote.last_updated_at) * 1000 || 0);
      }
      return { usd, eur, gbp, lastUpdated: lastUpdated || Date.now() };
    },
  },
  {
    name: "Coinbase",
    async run() {
      const json = await getJson("https://api.coinbase.com/v2/exchange-rates?currency=USD");
      const rates = json?.data?.rates || {};
      const usd = {};
      for (const code of ASSET_CODES) {
        // The endpoint quotes 1 USD in the asset, so the price is its inverse.
        const perDollar = Number(rates[code]) || 0;
        usd[code] = perDollar > 0 ? 1 / perDollar : 0;
      }
      return { usd, lastUpdated: Date.now() };
    },
  },
  {
    name: "Kraken",
    async run() {
      const json = await getJson("https://api.kraken.com/0/public/Ticker?pair=XBTUSD,ETHUSD,USDTUSD");
      const result = json?.result || {};
      const last = (needle) => {
        const key = Object.keys(result).find((name) => name.includes(needle));
        const price = key ? Number(result[key]?.c?.[0]) : 0;
        return price > 0 ? price : 0;
      };
      return {
        usd: { BTC: last("XBT") || last("BTC"), ETH: last("ETH"), USDT: last("USDT") },
        lastUpdated: Date.now(),
      };
    },
  },
];

/** EUR and GBP per USD, used only when a provider quotes USD alone. */
async function fetchFx() {
  try {
    const json = await getJson("https://open.er-api.com/v6/latest/USD");
    const eur = Number(json?.rates?.EUR) || 0;
    const gbp = Number(json?.rates?.GBP) || 0;
    return eur && gbp ? { eur, gbp } : null;
  } catch {
    return null;
  }
}

function assemble(raw, fx, providerName) {
  const assets = ASSET_CODES.map((code) => {
    // Prices are rounded to a sane precision: derived quotes carry float noise.
    const usd = round(Number(raw.usd?.[code]) || 0, code === "USDT" ? 6 : 2);
    const eur = Number(raw.eur?.[code]) || (fx && usd ? usd * fx.eur : 0);
    const gbp = Number(raw.gbp?.[code]) || (fx && usd ? usd * fx.gbp : 0);
    return {
      code,
      decimals: decimalsFor(code),
      usd,
      eur: round(eur),
      gbp: round(gbp),
      lastUpdated: Number(raw.lastUpdated) || Date.now(),
    };
  });
  const usedFx = assets.some((asset) => !Number(raw.eur?.[asset.code] || 0) || !Number(raw.gbp?.[asset.code] || 0));
  return {
    assets,
    source: usedFx && fx ? `${providerName} + open.er-api.com` : providerName,
    provider: providerName,
    fetchedAt: Date.now(),
  };
}

/* ---------------------------------------------------------------- cache state */

// Per-isolate: every dashboard session on the same worker shares one fetch.
let cache = { at: 0, data: null };
// Last successful response of any age, for stale display.
let lastGood = null;

const empty = () => ({
  assets: ASSET_CODES.map((code) => ({
    code,
    decimals: decimalsFor(code),
    usd: 0,
    eur: 0,
    gbp: 0,
    lastUpdated: 0,
  })),
  source: "",
  provider: "",
  fetchedAt: 0,
});

/**
 * Current prices. `force` bypasses the 60 second cache (the Refresh button).
 * Always resolves: on total failure it returns the last good quote, flagged
 * stale, or an empty quote when nothing has ever succeeded.
 */
export async function loadRates({ force = false } = {}) {
  const now = Date.now();
  if (!force && cache.data && now - cache.at < TTL_MS) {
    return { ...cache.data, stale: false, cached: true, attempts: [] };
  }

  const attempts = [];
  for (const provider of PROVIDERS) {
    try {
      const raw = await provider.run();
      if (!ASSET_CODES.every((code) => Number(raw.usd?.[code]) > 0)) {
        throw new Error("Incomplete quotes returned");
      }
      const needsFx = ASSET_CODES.some(
        (code) => !(Number(raw.eur?.[code]) > 0) || !(Number(raw.gbp?.[code]) > 0),
      );
      const fx = needsFx ? await fetchFx() : null;
      const data = assemble(raw, fx, provider.name);
      cache = { at: Date.now(), data };
      lastGood = data;
      return { ...data, stale: false, cached: false, attempts };
    } catch (error) {
      attempts.push({ provider: provider.name, error: String(error?.message || error) });
    }
  }

  if (lastGood) {
    return { ...lastGood, stale: true, cached: true, attempts, error: "All price providers failed" };
  }
  return { ...empty(), stale: true, cached: false, attempts, error: "Price service unavailable" };
}

/** Diagnostics: every provider called independently, for the health probe. */
export async function probeProviders() {
  const results = [];
  for (const provider of PROVIDERS) {
    const started = Date.now();
    try {
      const raw = await provider.run();
      results.push({
        provider: provider.name,
        ok: ASSET_CODES.every((code) => Number(raw.usd?.[code]) > 0),
        ms: Date.now() - started,
        usd: Object.fromEntries(ASSET_CODES.map((code) => [code, round(raw.usd?.[code], 6)])),
      });
    } catch (error) {
      results.push({ provider: provider.name, ok: false, ms: Date.now() - started, error: String(error?.message || error) });
    }
  }
  return results;
}