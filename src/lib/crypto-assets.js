// Shared cryptocurrency vocabulary, address validation and valuation maths.
// Pure functions only: used by the browser components and by the server code,
// so the displayed total and the stored total can never drift apart.
import { CRYPTO_BY_CODE, cryptoDecimals } from "./crypto-catalog.js";

export const ASSET_META = {
  BTC: { code: "BTC", name: "Bitcoin", glyph: "₿", color: "#F7931A", decimals: 8, networks: ["bitcoin"] },
  ETH: { code: "ETH", name: "Ethereum", glyph: "Ξ", color: "#627EEA", decimals: 8, networks: ["ethereum"] },
  USDT: { code: "USDT", name: "Tether", glyph: "₮", color: "#26A17B", decimals: 2, networks: ["tron", "ethereum", "bsc"] },
};

export const ASSET_CODES = ["BTC", "ETH", "USDT"];

export const CURRENCIES = [
  { code: "USD", label: "USD — US Dollar" },
  { code: "EUR", label: "EUR — Euro" },
  { code: "GBP", label: "GBP — British Pound" },
];

export const NETWORKS = {
  bitcoin: {
    code: "bitcoin",
    label: "Bitcoin",
    asset: "BTC",
    explorer: (address) => `https://mempool.space/address/${address}`,
    pattern: /^(bc1[a-z0-9]{25,62}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/,
  },
  ethereum: {
    code: "ethereum",
    label: "Ethereum (ERC-20)",
    asset: "ETH",
    explorer: (address) => `https://etherscan.io/address/${address}`,
    pattern: /^0x[a-fA-F0-9]{40}$/,
  },
  tron: {
    code: "tron",
    label: "Tron (TRC-20)",
    asset: "USDT",
    explorer: (address) => `https://tronscan.org/#/address/${address}`,
    pattern: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
  },
  bsc: {
    code: "bsc",
    label: "BNB Smart Chain (BEP-20)",
    asset: "USDT",
    explorer: (address) => `https://bscscan.com/address/${address}`,
    pattern: /^0x[a-fA-F0-9]{40}$/,
  },
};

export const RECORD_TYPES = [
  "deposit",
  "withdrawal",
  "trading",
  "transfer",
  "adjustment",
  "correction",
  "research",
  "deposit_withdrawal",
];

// The three entry kinds the desk records from the client file.
export const FORM_RECORD_TYPES = ["research", "trading", "deposit_withdrawal"];

// A withdrawal and a deduction reduce the holding; everything else adds to it.
export const RECORD_SIGN = {
  deposit: 1,
  withdrawal: -1,
  trading: 1,
  transfer: 1,
  adjustment: 1,
  correction: 1,
  research: 1,
  deposit_withdrawal: 1,
};

// Any coin from the wider catalog keeps its own mark; only an unknown code falls back.
export const assetMeta = (code) =>
  ASSET_META[code] || CRYPTO_BY_CODE[String(code || "").toUpperCase()] || ASSET_META.BTC;

export const networksForAsset = (asset) => {
  const meta = ASSET_META[asset];
  return meta ? meta.networks.map((code) => NETWORKS[code]) : [];
};

export const networkFor = (code) => NETWORKS[code] || null;

export function validateAddress(networkCode, rawAddress) {
  const network = NETWORKS[networkCode];
  const address = String(rawAddress || "").trim();
  if (!network) return { ok: false, message: "Select a network" };
  if (!address) return { ok: false, message: "Enter a public address" };
  if (!network.pattern.test(address)) {
    return { ok: false, message: `That is not a valid ${network.label} address` };
  }
  return { ok: true, address };
}

export const explorerUrl = (networkCode, address) => {
  const network = NETWORKS[networkCode];
  return network && address ? network.explorer(address) : "";
};

export const priceIn = (quote, currency) => {
  if (!quote) return 0;
  const key = String(currency || "USD").toLowerCase();
  return Number(quote[key]) || 0;
};

export const tokenAmount = (value, decimals = 8) => {
  const number = Number(value || 0);
  if (!number) return "0";
  return number.toFixed(decimals).replace(/\.?0+$/, "");
};

export const fiat = (value, currency = "USD") =>
  Number(value || 0).toLocaleString("en-US", { style: "currency", currency, maximumFractionDigits: 2 });

/**
 * Turns holdings into the rows the asset cards and the total card render.
 * balances: [{ asset, quantity }]; rates: { assets: [{ code, usd, eur, gbp, lastUpdated }] }
 */
export function buildAssetRows(balances = [], rates, currency = "USD") {
  const quotes = rates?.assets || [];
  const rows = ASSET_CODES.map((code) => {
    const meta = ASSET_META[code];
    const holding = balances.find((item) => item.asset === code);
    const quote = quotes.find((item) => item.code === code) || {};
    const quantity = Number(holding?.quantity) || 0;
    const price = priceIn(quote, currency);
    return {
      code,
      name: meta.name,
      glyph: meta.glyph,
      color: meta.color,
      decimals: meta.decimals,
      quantity,
      price,
      value: quantity * price,
      lastUpdated: Number(quote.lastUpdated) || 0,
    };
  });

  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const stamps = rows.map((row) => row.lastUpdated).filter(Boolean);
  return {
    rows,
    total,
    currency,
    lastUpdated: stamps.length ? Math.max(...stamps) : 0,
  };
}

/**
 * Net quantity per asset. A correction replaces the entry it supersedes, so the
 * superseded record is excluded instead of being counted twice.
 */
export function quantitiesFromRecords(records = []) {
  const superseded = new Set(records.map((record) => record.supersedes).filter(Boolean));
  const active = records.filter((record) => !superseded.has(record.id));
  return ASSET_CODES.map((code) => ({
    asset: code,
    quantity: active
      .filter((record) => record.asset === code)
      .reduce((sum, record) => sum + (Number(record.quantity) || 0) * (RECORD_SIGN[record.record_type] ?? 1), 0),
  }));
}

export function documentedHoldings(records) {
  const superseded = new Set(records.map((record) => record.supersedes).filter(Boolean));
  return quantitiesFromRecords(records.filter((record) =>
    !record.is_demo && record.case_id !== "demo-wallet" && !superseded.has(record.id)
    && ["verified", "confirmed_recovery"].includes(record.verification_status)
    && String(record.evidence_source || "").trim() && Boolean(record.evidence_uri),
  ));
}

export const recordValue = (record, currency = "USD") => {
  const key = `original_${String(currency).toLowerCase()}`;
  return Number(record?.[key]) || 0;
};

/* ------------------------------------------------------- decimal-safe maths */

export const round = (value, decimals = 8) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  const factor = 10 ** decimals;
  return Math.round(number * factor) / factor;
};

export const decimalsFor = (asset) => ASSET_META[asset]?.decimals ?? cryptoDecimals(asset);

// Only digits and one decimal separator: a negative amount can never be typed.
export const sanitizeAmount = (raw) => {
  const cleaned = String(raw ?? "").replace(/[^\d.]/g, "");
  const [whole, ...rest] = cleaned.split(".");
  return rest.length ? `${whole}.${rest.join("")}` : whole;
};

/** null means "no usable price": never silently treat it as zero. */
export const usdFromQuantity = (quantity, price) => {
  const amount = Math.max(0, Number(quantity) || 0);
  const unit = Number(price) || 0;
  if (!(unit > 0)) return null;
  return round(amount * unit, 2);
};

export const quantityFromUsd = (usd, price, asset = "BTC") => {
  const amount = Math.max(0, Number(usd) || 0);
  const unit = Number(price) || 0;
  if (!(unit > 0)) return null;
  return round(amount / unit, decimalsFor(asset));
};