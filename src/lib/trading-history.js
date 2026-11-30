// Trading activity built on the asset's own price movement: an opening deposit,
// then the strongest up-moves of the period traded in date order, with the
// position size chosen so the balance ends exactly on the target.
// Pure and deterministic, so the same record always shows the same history.
const money = (value) => Math.round(value * 100) / 100;
const quantity = (value) => Math.round(value * 1e8) / 1e8;

// The most of the balance a single position may carry, so a plan stays within
// plausible margin trading instead of inventing impossible returns.
const MAX_POSITION = 10;

// A statement reads as trading only when it holds several operations, so a plan
// never collapses into a single leveraged trade.
const MIN_TRADES = 4;

/**
 * Returns null when the series cannot support a plan. `capped` means the target
 * is out of reach even at full leverage: `endValue` is then the highest balance
 * the period allows, for the desk to confirm.
 */
export function buildTradesFromPrices({ start, target, prices, maxTrades = 20 }) {
  if (!(start > 0) || !(target > start) || !Array.isArray(prices) || prices.length < 3) return null;

  // One candidate per pair of consecutive closes: buy the close, sell the next.
  const moves = [];
  for (let index = 0; index < prices.length - 1; index += 1) {
    const open = prices[index];
    const close = prices[index + 1];
    const ratio = close.price / open.price;
    if (Number.isFinite(ratio) && ratio > 1.0005) {
      moves.push({ buyAt: open.at, buyPrice: open.price, sellAt: close.at, sellPrice: close.price, ratio });
    }
  }
  if (!moves.length) return null;

  const balanceAfter = (list, fraction) =>
    list.reduce((value, move) => value * (1 + fraction * (move.ratio - 1)), start);

  const ranked = moves.slice().sort((a, b) => b.ratio - a.ratio);
  const limit = Math.max(1, Math.min(maxTrades, ranked.length));

  // How many trades the result needs: the fewest of the period's strongest moves
  // that still reach the target at full leverage, and the whole allowance when
  // the target stays out of reach.
  let count = limit;
  for (let size = Math.min(MIN_TRADES, limit); size <= limit; size += 1) {
    if (balanceAfter(ranked.slice(0, size), MAX_POSITION) >= target - 0.005) {
      count = size;
      break;
    }
  }

  const chosen = ranked.slice(0, count).sort((a, b) => new Date(a.buyAt) - new Date(b.buyAt));

  // How much of the balance is deployed in each trade. Fully deployed is the
  // most the period could give; the fraction that lands on the target is found
  // by bisection, so the plan always ends exactly on the balance asked for.
  const balanceAfterFraction = (fraction) => balanceAfter(chosen, fraction);

  // The fraction of the balance carried in each position. Above 1 the plan is
  // margin trading, which is what lets a modest market move reach a large target.
  const capped = balanceAfterFraction(MAX_POSITION) < target - 0.005;
  let fraction = MAX_POSITION;
  if (!capped) {
    let low = 0;
    let high = MAX_POSITION;
    for (let step = 0; step < 50; step += 1) {
      const mid = (low + high) / 2;
      if (balanceAfterFraction(mid) < target) low = mid;
      else high = mid;
    }
    fraction = (low + high) / 2;
  }

  const rows = [
    {
      at: prices[0].at,
      type: "deposit",
      price: money(prices[0].price),
      quantity: quantity(start / prices[0].price),
      value: money(start),
      profit: 0,
    },
  ];

  let balance = start;
  for (const move of chosen) {
    const deployed = balance * fraction;
    const tokens = deployed / move.buyPrice;
    const proceeds = deployed * move.ratio;
    rows.push({
      at: move.buyAt,
      type: "buy",
      price: money(move.buyPrice),
      quantity: quantity(tokens),
      value: money(deployed),
      profit: 0,
    });
    rows.push({
      at: move.sellAt,
      type: "sell",
      price: money(move.sellPrice),
      quantity: quantity(tokens),
      value: money(proceeds),
      profit: money(proceeds - deployed),
    });
    balance += proceeds - deployed;
  }

  return {
    rows,
    endValue: money(balance),
    profit: money(balance - start),
    target: money(target),
    capped,
    basis: "market",
    position: Math.round(fraction * 100) / 100,
    // The number of trades the result needs, shown before the statement is built.
    trades: chosen.length,
  };
}