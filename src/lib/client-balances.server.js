import { caseCoinTotals, caseTotals } from "./case-totals.js";
import { convertFiat, getFiatRates } from "./fx.server.js";

export async function buildClientBalances(records = [], selectedCurrency = "USD") {
  const replaced = new Set(records.map((record) => record.supersedes).filter(Boolean));
  const research = records.filter((record) => record.case_id !== "demo-wallet" && !replaced.has(record.id));
  const totalsUsd = caseTotals(research);
  const fx = selectedCurrency === "USD" ? null : await getFiatRates();
  const currency = selectedCurrency === "USD" || fx?.rates?.[selectedCurrency] ? selectedCurrency : "USD";
  const toFiat = (totals) => ({
    ...totals,
    lost: convertFiat(totals.lost, "USD", currency, fx),
    target: convertFiat(totals.target, "USD", currency, fx),
    confirmed: convertFiat(totals.confirmed, "USD", currency, fx),
    unconfirmed: convertFiat(totals.unconfirmed, "USD", currency, fx),
  });
  const codes = new Set(research.map((record) => String(record.asset || "").toUpperCase()).filter(Boolean));
  const coinGroups = [...codes].map((code) => {
    const own = research.filter((record) => String(record.asset || "").toUpperCase() === code);
    return { code, coin: caseCoinTotals(own, code), fiat: toFiat(caseTotals(own)), count: own.length };
  });
  return {
    currency, totals: toFiat(totalsUsd), totalsUsd, coinGroups,
    fx: fx && { source: fx.source, referenceDate: fx.referenceDate, stale: fx.stale },
  };
}
