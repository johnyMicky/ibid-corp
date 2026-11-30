import { ASSET_CODES } from "@/lib/crypto-assets";
import { cryptoBalances, splitAllocations } from "@/lib/banking";

/**
 * The wallets a client can exchange between: the main account (minus the splits
 * taken from it) plus every additional account the desk has opened.
 */
export function buildExchangeWallets(records = [], requests = [], currency = "USD", mainLabel = "Main account") {
  const held = cryptoBalances(records, [], currency);
  const allocated = splitAllocations(requests);

  return ASSET_CODES.map((code) => {
    const main = Math.max(0, (held.find((row) => row.code === code)?.quantity || 0) - (allocated[code] || 0));
    const accounts = [];
    if (main > 0) {
      accounts.push({ id: "main", label: mainLabel, value: "Main account", quantity: main });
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
        accounts.push({ id: row.id, label: row.label, value: row.label, quantity: Number(row.amount) });
      });
    return { code, accounts, total: accounts.reduce((sum, account) => sum + account.quantity, 0) };
  });
}