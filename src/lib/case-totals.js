import { statementTotals } from "./trading-totals.js";

/**
 * The money a case carries: what the client reports as lost, the profit its
 * approved statements realise, and the figure the desk typed in by hand as
 * unconfirmed. All figures are sums of the case's own records.
 */
function activeRecords(records) {
  const replaced = new Set(records.map(({ supersedes }) => supersedes).filter(Boolean));
  return records.filter((record) => !replaced.has(record.id));
}

const hasEvidence = (record) => ["verified", "confirmed_recovery"].includes(record.verification_status)
  && Boolean(String(record.evidence_source || "").trim()) && Boolean(record.evidence_uri);

function confirmedAmount(record) {
  if (record.is_demo) return 0;
  const attested = record.confirmed_by && record.confirmed_at;
  const documented = record.confirmed_evidence_source && record.confirmed_evidence_uri;
  if (record.confirmed_amount > 0 && (attested || documented)) {
    return Number(record.confirmed_amount);
  }
  return hasEvidence(record) && record.trading_history_verified === true && !record.trading_history_simulated
    ? statementTotals(record.trading_history || []).profit
    : 0;
}

export function caseTotals(records = []) {
  return activeRecords(records).reduce(
    (totals, record) => ({
      lost: totals.lost + (Number(record.lost_amount) || 0),
      confirmed: totals.confirmed + confirmedAmount(record),
      unconfirmed: totals.unconfirmed + (Number(record.unconfirmed_profit) || 0),
      count: totals.count + 1,
    }),
    { lost: 0, confirmed: 0, unconfirmed: 0, count: 0 },
  );
}

/** The price one coin was worth when the record was filed, in USD. */
function recordPrice(record) {
  const price = Number(record.price_at_creation) || 0;
  if (price > 0) return price;
  const quantity = Number(record.quantity) || 0;
  const usd = Number(record.original_usd) || 0;
  return quantity > 0 && usd > 0 ? usd / quantity : 0;
}

/**
 * The same figures counted in the coin the records were filed in: each
 * record's dollar amount is turned into coin units at the price recorded with it,
 * so a file of BTC records reads in BTC.
 */
export function caseCoinTotals(records = [], asset = "BTC", fallbackPrice = 0) {
  return activeRecords(records)
    .filter((record) => String(record.asset || "").toUpperCase() === asset)
    .reduce(
      (totals, record) => {
        const price = recordPrice(record) || Number(fallbackPrice) || 0;
        if (!(price > 0)) return totals;
        return {
          lost: totals.lost + (Number(record.lost_amount) || 0) / price,
          confirmed: totals.confirmed + confirmedAmount(record) / price,
          unconfirmed: totals.unconfirmed + (Number(record.unconfirmed_profit) || 0) / price,
          count: totals.count + 1,
        };
      },
      { lost: 0, confirmed: 0, unconfirmed: 0, count: 0 },
    );
}

/** Every buy, sell, deposit and withdrawal the case's records carry. */
export function actionCounts(records = []) {
  const totals = { buy: 0, sell: 0, withdraw: 0, deposit: 0 };
  records.forEach((record) => {
    const history = record.trading_history || [];
    history.forEach((row) => {
      if (row.type === "buy") totals.buy += 1;
      else if (row.type === "sell") totals.sell += 1;
      else if (row.type === "deposit") totals.deposit += 1;
    });
    // A record that documents a single movement has no history of its own.
    if (!history.length) {
      if (record.record_type === "withdrawal") totals.withdraw += 1;
      else if (record.record_type === "deposit" || record.record_type === "deposit_withdrawal") totals.deposit += 1;
    }
  });
  return totals;
}

/** The companies the case's records happened with. */
export function companiesOf(records = []) {
  return [...new Set(records.map((record) => String(record.company || "").trim()).filter(Boolean))].join(", ");
}

/** The case's investment period: its earliest start and its latest end. */
export function periodOf(records = []) {
  const starts = records.map((item) => item.transaction_date).filter(Boolean).sort();
  const ends = records.map((item) => item.transaction_end_date).filter(Boolean).sort();
  return {
    from: starts[0] || ends[0] || "",
    to: ends[ends.length - 1] || starts[starts.length - 1] || "",
  };
}