const money = (value) => Math.round((Number(value) || 0) * 100) / 100;

/**
 * The figures a statement reports: the opening deposit, the closing balance and
 * the profit between them. A row's own value is the operation it performed, so
 * the closing balance is the deposit plus every realised profit, never the value
 * of the last trade (which is larger as soon as a position is leveraged).
 */
export function statementTotals(rows = []) {
  const deposit = rows[0] || null;
  const start = money(deposit?.value);
  const profit = money(rows.reduce((sum, row) => sum + (Number(row.profit) || 0), 0));
  return { deposit, start, profit, end: money(start + profit) };
}