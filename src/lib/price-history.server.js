// Server-only historical prices. Closes for a past period, read from keyless
// market feeds with fallbacks: hourly inside short ranges, daily beyond them.
// No price is ever invented: an empty list tells the caller the market data was
// unavailable.
const UA = "IBID-CORPResearch/1.0 (research valuation)";
const TIMEOUT_MS = 9000;
const MAX_POINTS = 2000;
const DAY = 86400000;

const COINGECKO_IDS = { BTC: "bitcoin", ETH: "ethereum", USDT: "tether" };
// Coinbase quotes in USD; a token that is itself USDT is tracked against USDC.
const COINBASE_PRODUCTS = { BTC: "BTC-USD", ETH: "ETH-USD", USDT: "USDC-USD" };
const KRAKEN_PAIRS = { BTC: "XBTUSD", ETH: "ETHUSD", USDT: "USDTZUSD" };

const iso = (ms) => new Date(ms).toISOString();
const newestFirst = (a, b) => (a.at < b.at ? -1 : 1);

async function getJson(url) {
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": UA },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function fromCoinGecko(asset, fromMs, toMs) {
  const id = COINGECKO_IDS[asset];
  if (!id) return [];
  const json = await getJson(
    `https://api.coingecko.com/api/v3/coins/${id}/market_chart/range?vs_currency=usd&from=${Math.floor(
      fromMs / 1000,
    )}&to=${Math.floor(toMs / 1000)}`,
  );
  return (json?.prices || [])
    .map(([ms, price]) => ({ at: iso(Number(ms)), price: Number(price) }))
    .filter((point) => point.price > 0);
}

// Kraken answers up to 720 candles per request, so the interval follows the
// length of the period and a very long period is read from its most recent end.
async function fromKraken(asset, fromMs, toMs) {
  const pair = KRAKEN_PAIRS[asset];
  if (!pair) return [];
  const span = toMs - fromMs;
  const interval = span <= 20 * DAY ? 60 : span <= 90 * DAY ? 240 : 1440;
  const since = interval === 1440 && span > 700 * DAY ? toMs - 700 * DAY : fromMs;
  const json = await getJson(
    `https://api.kraken.com/0/public/OHLC?pair=${pair}&interval=${interval}&since=${Math.floor(since / 1000)}`,
  );
  const key = Object.keys(json?.result || {}).find((item) => item !== "last");
  const rows = json?.result?.[key] || [];
  return rows
    .map((row) => ({ at: iso(Number(row[0]) * 1000), price: Number(row[4]) }))
    .filter((point) => point.price > 0 && new Date(point.at).getTime() <= toMs)
    .sort(newestFirst);
}

// Coinbase caps a request at 300 candles, so a longer period is read in windows.
async function fromCoinbase(asset, fromMs, toMs) {
  const product = COINBASE_PRODUCTS[asset];
  if (!product) return [];
  const step = 299 * DAY;
  const points = [];
  for (let cursor = fromMs; cursor < toMs; cursor += step) {
    const end = Math.min(cursor + step, toMs);
    const rows = await getJson(
      `https://api.exchange.coinbase.com/products/${product}/candles?granularity=86400&start=${iso(
        cursor,
      )}&end=${iso(end)}`,
    );
    if (Array.isArray(rows)) {
      points.push(
        ...rows
          .map((row) => ({ at: iso(Number(row[0]) * 1000), price: Number(row[4]) }))
          .filter((point) => point.price > 0),
      );
    }
  }
  return points.sort(newestFirst);
}

/** Market closes for one asset between two ISO dates, oldest first. */
export async function loadPriceSeries(asset, from, to) {
  const fromMs = new Date(`${from}T00:00:00Z`).getTime();
  const toMs = new Date(`${to}T23:59:59Z`).getTime();
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs) || toMs <= fromMs) return [];
  for (const provider of [fromCoinGecko, fromKraken, fromCoinbase]) {
    try {
      const series = await provider(asset, fromMs, toMs);
      if (series.length >= 3) return series.slice(-MAX_POINTS);
    } catch {
      // The next provider is tried.
    }
  }
  return [];
}