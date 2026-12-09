/**
 * The wallets a client can move money from: the confirmed balance of the main
 * account (minus everything already committed) plus every active additional
 * account. Only confirmed money can leave, so the counts match the server.
 * `confirmedRows` are the portfolio rows: [{ code, quantity }].
 */
export function buildExchangeWallets(confirmedRows = [], requests = [], mainLabel = "Main account") {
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

  return (confirmedRows || []).map((row) => {
    const code = row.code;
    const confirmed = Math.max(0, (Number(row.quantity) || 0) - (committed[code] || 0));
    const accounts = [];

    if (confirmed > 0) {
      accounts.push({ id: "main", label: mainLabel, value: "Main account", quantity: confirmed, confirmed });
    }

    (requests || [])
      .filter(
        (item) =>
          item.status === "active" &&
          item.asset === code &&
          (item.purpose === "split" || item.purpose === "deposit") &&
          Number(item.amount) > 0,
      )
      .forEach((item) => {
        const amount = Number(item.amount) || 0;
        accounts.push({ id: item.id, label: item.label, value: item.label, quantity: amount, confirmed: amount });
      });

    return { code, accounts, total: accounts.reduce((sum, account) => sum + account.quantity, 0) };
  });
}
