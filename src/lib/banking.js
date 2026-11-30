// Banking view of a client's linked accounts: balances split into confirmed and
// unconfirmed, and separated into crypto holdings and fiat accounts.
// Pure functions only, so the dashboard and any other view stay consistent.

import { ASSET_CODES, assetMeta, quantitiesFromRecords, documentedHoldings, recordValue } from "@/lib/crypto-assets";

const CONFIRMED_STATES = ["verified", "confirmed_recovery"];

export function normalizeAccounts(linked) {
  return (linked || []).map((row) => {
    const confirmed = Number(row.confirmed_balance ?? row.balance ?? 0) || 0;
    const unconfirmed = Number(row.unconfirmed_balance ?? 0) || 0;
    return {
      id: row.id,
      kind: row.kind || "bank",
      institution: row.institution || "",
      region: row.region || "",
      reference: row.reference || "",
      identifier: row.account_identifier || row.address || "",
      holder: row.holder_name || row.client_name || "",
      currency: row.currency || "",
      asset: row.asset || "",
      network: row.network || "",
      status: row.status || "linked",
      whitelisted: Boolean(row.whitelisted),
      syncedAt: row.balance_synced_at || row.updated_date || "",
      confirmed,
      unconfirmed,
    };
  });
}

export function currencyTotals(accounts) {
  const groups = new Map();
  accounts
    .filter((account) => account.kind !== "wallet" && account.currency)
    .forEach((account) => {
      const group = groups.get(account.currency) || { currency: account.currency, confirmed: 0, unconfirmed: 0 };
      group.confirmed += account.confirmed;
      group.unconfirmed += account.unconfirmed;
      groups.set(account.currency, group);
    });
  return [...groups.values()].sort((a, b) => b.confirmed - a.confirmed);
}

/** Fiat accounts grouped by currency, keeping the institutions that hold them. */
export function groupFiatAccounts(accounts) {
  const groups = new Map();
  accounts
    .filter((account) => account.kind !== "wallet" && account.currency)
    .forEach((account) => {
      const group = groups.get(account.currency) || {
        currency: account.currency,
        confirmed: 0,
        unconfirmed: 0,
        accounts: [],
      };
      group.confirmed += account.confirmed;
      group.unconfirmed += account.unconfirmed;
      group.accounts.push(account);
      groups.set(account.currency, group);
    });
  return [...groups.values()].sort((a, b) => b.confirmed - a.confirmed);
}

/** One row per cryptocurrency: quantity held, its value, and how far it is confirmed. */
export function cryptoBalances(records, accounts, currency) {
  const displayRecords = records.filter((record) => !record.is_demo && record.case_id !== "demo-wallet");
  const quantities = quantitiesFromRecords(displayRecords);
  const confirmedHoldings = documentedHoldings(displayRecords);
  const total = (rows) => rows.reduce((sum, record) => sum + recordValue(record, currency), 0);

  return ASSET_CODES.map((code) => {
    const meta = assetMeta(code);
    const own = displayRecords.filter((record) => record.asset === code);
    const confirmedRows = own.filter((record) =>
      CONFIRMED_STATES.includes(record.verification_status) && record.evidence_uri && record.evidence_source);
    const quantity = quantities.find((row) => row.asset === code)?.quantity || 0;
    const confirmedQuantity = Math.max(0, confirmedHoldings.find((row) => row.asset === code)?.quantity || 0);
    return {
      code,
      name: meta.name,
      glyph: meta.glyph,
      color: meta.color,
      decimals: meta.decimals,
      quantity,
      confirmedQuantity,
      unconfirmedQuantity: Math.max(0, quantity - confirmedQuantity),
      confirmed: total(confirmedRows),
      unconfirmed: total(own.filter((record) => !confirmedRows.includes(record))),
      holders: accounts.filter((account) => account.asset === code).map((account) => account.institution),
    };
  });
}

/**
 * A split takes part of a wallet into its own account and leaves the rest where
 * it was, so the quantity already moved out is subtracted from the main account.
 */
export function splitAllocations(requests = []) {
  return (requests || [])
    .filter(
      (row) =>
        row.purpose === "split" &&
        row.status !== "declined" &&
        (!row.source_account || row.source_account === "Main account"),
    )
    .reduce((totals, row) => {
      const code = String(row.asset || "").toUpperCase();
      const amount = Number(row.amount) || 0;
      if (code && amount > 0) totals[code] = (totals[code] || 0) + amount;
      return totals;
    }, {});
}

/** One token's value at the holding's own valuation, per asset. */
export function unitPrices(rows = []) {
  return rows.reduce((prices, row) => {
    if (row.quantity > 0) prices[row.code] = (row.confirmed + row.unconfirmed) / row.quantity;
    return prices;
  }, {});
}

export function kindCounts(accounts) {
  return accounts.reduce(
    (counts, account) => ({ ...counts, [account.kind]: (counts[account.kind] || 0) + 1 }),
    {},
  );
}