import { ASSET_CODES } from "@/lib/crypto-assets";
import { cryptoBalances } from "@/lib/banking";

/**
 * The wallets a client can move money from: the confirmed balance of the main
 * account (minus everything already committed) plus every active additional
 * account. Only confirmed money can leave, so the counts here match the server.
 */
export function buildExchangeWallets(records = [], requests = [], currency = "USD", mainLabel = "Main account") {
  const held = cryptoBalances(records, [], currency);

  const committed = (requests || [])
    .filter(
      (row) =>
        row.status !== "declined" &&
        ["split", "withdraw", "exchange"].includes(row.purpose) &&
        (!row.source_account || row.source_account === "Main account"),
    )
    .reduce((totals, row) => {
      const code = String(row.asset || "").toUpperCase();
      const amount = Number(row.amount) || 0;
      if (code && amount > 0) totals[code] = (totals[code] || 0) + amount;
      return totals;
    }, {});

  return ASSET_CODES.map((code) => {
    const row = held.find((item) => item.code === code);
    const confirmed = Math.max(0, (row?.confirmedQuantity || 0) - (committed[code] || 0));
    const accounts = [];

    if (confirmed > 0) {
      accounts.push({ id: "main", label: mainLabel, value: "Main account", quantity: confirmed, confirmed });
    }

    (requests || [])
      .filter(
        (row) =>
          row.status === "active" &&
          row.asset === code &&
          (row.purpose === "split" || row.purpose === "deposit") &&
          Number(row.amount) > 0,
      )
      .forEach((row) => {
        const amount = Number(row.amount) || 0;
        accounts.push({ id: row.id, label: row.label, value: row.label, quantity: amount, confirmed: amount });
      });

    return { code, accounts, total: accounts.reduce((sum, account) => sum + account.quantity, 0) };
  });
}
