export function illustrativeScenarios(records, email) {
  const owner = String(email || "").trim().toLowerCase();
  const superseded = new Set(records.map((record) => record.supersedes).filter(Boolean));
  return records.filter((record) =>
    owner && String(record.client_email || "").trim().toLowerCase() === owner &&
    !record.is_demo && !superseded.has(record.id) && record.illustrative_scenario?.rows?.length,
  ).map((record) => ({ ...record.illustrative_scenario, id: record.id }));
}

const money = (value) => Math.round((Number(value) || 0) * 100) / 100;

/**
 * The scenario as a statement ledger: the opening deposit, then every operation
 * with the balance the account carries after it, so the table reconciles with
 * the closing figure instead of ending on a leveraged trade value.
 */
export function scenarioLedger(scenario) {
  const rows = scenario?.rows || [];
  const start = money(rows[0]?.value);
  const profit = money(rows.reduce((sum, row) => sum + (Number(row.profit) || 0), 0));
  let running = start;
  return {
    start,
    profit,
    end: money(start + profit),
    rows: rows.map((row) => {
      running = money(running + (Number(row.profit) || 0));
      return { ...row, balance: running };
    }),
  };
}

export function scenarioRows(scenario) {
  const day = (at) => {
    const date = new Date(at);
    return Number.isNaN(date.getTime()) ? "—" : date.toISOString().slice(0, 10);
  };
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  return scenario.rows.map((row) => [
    day(row.at),
    ({ deposit: "Starting allocation", buy: "Simulated buy", sell: "Simulated sell" })[row.type] || "Simulated activity",
    usd.format(row.value),
  ]);
}
