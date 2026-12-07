// Wallets we actually meet in cases. Keep this list short; "other" covers the rest.
export const WALLETS = [
  { code: "atomic", label: "Atomic Wallet" },
  { code: "trust", label: "Trust Wallet" },
  { code: "exodus", label: "Exodus" },
  { code: "metamask", label: "MetaMask" },
  { code: "coinbase", label: "Coinbase Wallet" },
  { code: "blockchain", label: "Blockchain.com" },
  { code: "binance", label: "Binance Wallet" },
  { code: "ledger", label: "Ledger" },
  { code: "trezor", label: "Trezor" },
  { code: "phantom", label: "Phantom" },
  { code: "keplr", label: "Keplr" },
  { code: "other", label: "Other" },
];

export const WALLET_CODES = WALLETS.map((wallet) => wallet.code);

export const walletLabel = (code) => WALLETS.find((wallet) => wallet.code === code)?.label || code;
