import assert from "node:assert/strict";
import { test } from "node:test";
import { convertFiat } from "../../lib/fx.server.js";
import { caseTotals } from "../../lib/case-totals.js";
import { documentedHoldings } from "../../lib/crypto-assets.js";

test("ECB conversion uses a cross-rate and leaves the original unchanged", () => {
  const original = { amount: 120, currency: "USD" };
  const publication = { rates: { EUR: 1, USD: 1.2, GBP: 0.8 } };
  assert.equal(convertFiat(original.amount, original.currency, "EUR", publication), 100);
  assert.equal(convertFiat(original.amount, original.currency, "GBP", publication), 80);
  assert.equal(convertFiat(original.amount, original.currency, "GBP", {}), null);
  assert.deepEqual(original, { amount: 120, currency: "USD" });
});

test("demonstration and unsupported entries never count as documented holdings", () => {
  const record = { asset: "BTC", quantity: 5, evidence_source: "Statement", evidence_uri: "example", verification_status: "verified" };
  assert.equal(documentedHoldings([{ ...record, is_demo: true }, { ...record, evidence_uri: "" }])[0].quantity, 0);
  assert.equal(documentedHoldings([record])[0].quantity, 5);
});

test("generated results and replaced records never count as documented trading profits", () => {
  const record = { id: "older", lost_amount: 120, target_amount: 150, verification_status: "verified", evidence_source: "Statement", evidence_uri: "example", trading_history: [{ profit: 500 }], trading_history_verified: true };
  const corrected = { ...record, id: "newer", supersedes: "older", lost_amount: 100, target_amount: 200, unconfirmed_profit: 20, trading_history_simulated: true };
  assert.deepEqual(caseTotals([record, corrected, { target_amount: 50, unconfirmed_profit: 5 }]), { lost: 100, confirmed: 0, unconfirmed: 25, count: 2 });
});

test("confirmed totals require amount-specific evidence and exclude demonstration records", () => {
  const confirmation = { confirmed_amount: 40, confirmed_evidence_source: "Bank statement", confirmed_evidence_uri: "example" };
  assert.equal(caseTotals([
    { id: "one", ...confirmation },
    { id: "two", ...confirmation, confirmed_amount: 60 },
    { id: "three", ...confirmation, is_demo: true },
    { id: "four", ...confirmation, confirmed_evidence_uri: "" },
    { id: "five", target_amount: 300 },
    { id: "six", confirmed_amount: 25, confirmed_by: "staff@example.test", confirmed_at: "2026-12-02T00:00:00Z" },
    { id: "seven", confirmed_amount: 25, confirmed_by: "staff@example.test" },
  ]).confirmed, 125);
});

test("market data falls back to Coinbase, with ECB conversion and a priced USDT", async (context) => {
  const publication = '<Cube time="2026-11-30"><Cube currency="USD" rate="1.2"/><Cube currency="GBP" rate="0.8"/></Cube>';
  context.mock.method(globalThis, "fetch", async (url) => {
    if (String(url).includes("ecb.europa.eu")) return new Response(publication);
    if (String(url).includes("coingecko.com")) return new Response("", { status: 429 });
    if (String(url).includes("coinbase.com")) {
      return Response.json({ data: { rates: { BTC: "0.00001", ETH: "0.0004", USDT: "1.025" } } });
    }
    throw new Error("Unexpected provider");
  });
  const { loadRates } = await import("../../lib/market-rates.server.js");
  const prices = await loadRates({ force: true });
  assert.equal(prices.provider, "Coinbase");
  assert.equal(prices.fx.referenceDate, "2026-11-30");
  const usdt = prices.assets.find((row) => row.code === "USDT");
  assert.notEqual(usdt.usd, 1);
  assert.ok(usdt.eur > 0 && usdt.gbp > 0);
});
