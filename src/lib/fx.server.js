import { lastPublishedRate, savePublishedRate } from "./rate-cache.server.js";

// Server-only official fiat reference rates.
//
// The European Central Bank publishes one euro-based reference rate per working
// day. The euro is the base and every supported pair is derived from it, so an
// amount is converted once from its original currency and never converted a
// second time. The publication is cached for six hours; the last good
// publication is kept so an outage can still be shown as a stale reference with
// its own date instead of being replaced by a zero rate.
const TTL_MS = 6 * 60 * 60 * 1000;
const TIMEOUT_MS = 7000;
const ECB_URL = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml";
const SOURCE = "European Central Bank";
const UA = "IBID-CORPResearch/1.0 (reference rates)";

export const FIAT_CODES = ["USD", "EUR", "GBP"];

const round = (value, places = 8) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  const factor = 10 ** places;
  return Math.round(number * factor) / factor;
};

/** Reads the daily reference publication: its date and the supported rates. */
function parseReference(xml) {
  const referenceDate = /<Cube\s+time=["']([^"']+)["']/i.exec(xml)?.[1] || "";
  const rates = { EUR: 1 };
  const pattern = /<Cube\s+currency=["']([A-Z]{3})["']\s+rate=["']([0-9.]+)["']/gi;
  let match;
  while ((match = pattern.exec(xml))) {
    if (FIAT_CODES.includes(match[1])) rates[match[1]] = Number(match[2]) || 0;
  }
  return { referenceDate, rates };
}

let cache = { at: 0, data: null };
let lastGood = null;

const empty = (error) => ({
  base: "EUR",
  rates: {},
  referenceDate: "",
  source: SOURCE,
  fetchedAt: 0,
  stale: true,
  cached: false,
  error,
});

/**
 * The official fiat reference rates. `force` bypasses the cache (the Refresh
 * action). Always resolves: a failed fetch returns the last good publication
 * flagged stale, or an empty reference when nothing has ever been read.
 */
export async function getFiatRates({ force = false } = {}) {
  const now = Date.now();
  if (!force && cache.data && now - cache.at < TTL_MS) {
    return { ...cache.data, stale: false, cached: true };
  }

  if (!lastGood) {
    lastGood = await lastPublishedRate("ecb");
    if (!force && lastGood && now - lastGood.fetchedAt < TTL_MS) {
      cache = { at: lastGood.fetchedAt, data: lastGood };
      return { ...lastGood, stale: false, cached: true };
    }
  }

  try {
    const response = await fetch(ECB_URL, {
      headers: { accept: "application/xml", "user-agent": UA },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const parsed = parseReference(await response.text());
    if (!(parsed.rates.USD > 0) || !(parsed.rates.GBP > 0)) {
      throw new Error("Incomplete reference rates");
    }
    const data = {
      base: "EUR",
      rates: parsed.rates,
      referenceDate: parsed.referenceDate,
      source: SOURCE,
      fetchedAt: Date.now(),
    };
    cache = { at: Date.now(), data };
    lastGood = data;
    await savePublishedRate("ecb", data);
    return { ...data, stale: false, cached: false };
  } catch (error) {
    const message = String(error?.message || error);
    if (lastGood) return { ...lastGood, stale: true, cached: true, error: message };
    return empty(message);
  }
}

/** One unit of `from` expressed in `to`, taken from the euro-based reference. */
export function fiatRate(fx, from, to) {
  const source = Number(fx?.rates?.[from]);
  const target = Number(fx?.rates?.[to]);
  if (!(source > 0) || !(target > 0)) return 0;
  return round(target / source, 10);
}

/**
 * An amount converted once, from the currency it was originally recorded in.
 * Returns null when the reference carries no rate for the pair, so a caller can
 * report a missing conversion instead of silently showing zero.
 */
export function convertFiat(amount, from, to, fx) {
  const number = Number(amount);
  if (!Number.isFinite(number)) return null;
  if (from === to) return round(number, 2);
  const rate = fiatRate(fx, from, to);
  return rate > 0 ? round(number * rate, 2) : null;
}