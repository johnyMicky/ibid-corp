export function illustrativeScenarios(records, email) {
  const owner = String(email || "").trim().toLowerCase();
  const superseded = new Set(records.map((record) => record.supersedes).filter(Boolean));
  return records.filter((record) =>
    owner && String(record.client_email || "").trim().toLowerCase() === owner &&
    !record.is_demo && !superseded.has(record.id) && record.illustrative_scenario?.rows?.length,
  ).map((record) => ({ ...record.illustrative_scenario, id: record.id }));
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
