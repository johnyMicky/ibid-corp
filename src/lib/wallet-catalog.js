// Wallets we actually meet in cases. Logos come from the Simple Icons CDN;
// anything without a slug falls back to a coloured monogram.
export const WALLETS = [
  { code: "atomic", label: "Atomic Wallet", color: "#1E63C6", monogram: "A" },
  { code: "trust", label: "Trust Wallet", color: "#3375BB", monogram: "T", slug: "trustwallet" },
  { code: "exodus", label: "Exodus", color: "#4B3F92", monogram: "E", slug: "exodus" },
  { code: "metamask", label: "MetaMask", color: "#E2761B", monogram: "M", slug: "metamask" },
  { code: "coinbase", label: "Coinbase Wallet", color: "#0052FF", monogram: "C", slug: "coinbase" },
  { code: "blockchain", label: "Blockchain.com", color: "#121D33", monogram: "B" },
  { code: "binance", label: "Binance Wallet", color: "#F0B90B", monogram: "B", slug: "binance" },
  { code: "ledger", label: "Ledger", color: "#111111", monogram: "L", slug: "ledger" },
  { code: "trezor", label: "Trezor", color: "#01A970", monogram: "T", slug: "trezor" },
  { code: "phantom", label: "Phantom", color: "#8A7BF0", monogram: "P", slug: "phantom" },
  { code: "keplr", label: "Keplr", color: "#3D4DE0", monogram: "K", slug: "keplr" },
  { code: "other", label: "Other", color: "#64748B", monogram: "+" },
];

export const WALLET_CODES = WALLETS.map((wallet) => wallet.code);

export const walletLabel = (code) => WALLETS.find((wallet) => wallet.code === code)?.label || code;
