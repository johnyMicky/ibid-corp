// The crypto vocabulary offered when a client opens an additional account.
// Broader than the three assets a research record can hold, so a client can ask
// for an account in any major coin. Display metadata only.
export const CRYPTO_CATALOG = [
  { code: "BTC", name: "Bitcoin", glyph: "₿", color: "#F7931A", decimals: 8 },
  { code: "ETH", name: "Ethereum", glyph: "Ξ", color: "#627EEA", decimals: 8 },
  { code: "USDT", name: "Tether", glyph: "₮", color: "#26A17B", decimals: 2 },
  { code: "USDC", name: "USD Coin", glyph: "$", color: "#2775CA", decimals: 2 },
  { code: "BNB", name: "BNB", glyph: "B", color: "#F3BA2F", decimals: 6 },
  { code: "SOL", name: "Solana", glyph: "◎", color: "#14F195", decimals: 6 },
  { code: "XRP", name: "XRP", glyph: "X", color: "#23292F", decimals: 6 },
  { code: "ADA", name: "Cardano", glyph: "₳", color: "#0033AD", decimals: 6 },
  { code: "DOGE", name: "Dogecoin", glyph: "Ð", color: "#C2A633", decimals: 6 },
  { code: "TRX", name: "TRON", glyph: "T", color: "#FF060A", decimals: 6 },
  { code: "AVAX", name: "Avalanche", glyph: "A", color: "#E84142", decimals: 6 },
  { code: "DOT", name: "Polkadot", glyph: "●", color: "#E6007A", decimals: 6 },
  { code: "MATIC", name: "Polygon", glyph: "P", color: "#8247E5", decimals: 6 },
  { code: "LTC", name: "Litecoin", glyph: "Ł", color: "#345D9D", decimals: 8 },
  { code: "LINK", name: "Chainlink", glyph: "L", color: "#2A5ADA", decimals: 6 },
  { code: "BCH", name: "Bitcoin Cash", glyph: "B", color: "#8DC351", decimals: 8 },
  { code: "XLM", name: "Stellar", glyph: "S", color: "#7D00FF", decimals: 6 },
  { code: "ATOM", name: "Cosmos", glyph: "A", color: "#2E3148", decimals: 6 },
  { code: "ETC", name: "Ethereum Classic", glyph: "E", color: "#328332", decimals: 8 },
  { code: "FIL", name: "Filecoin", glyph: "F", color: "#0090FF", decimals: 6 },
  { code: "NEAR", name: "NEAR", glyph: "N", color: "#00EC97", decimals: 6 },
  { code: "APT", name: "Aptos", glyph: "A", color: "#06B6D4", decimals: 6 },
  { code: "ARB", name: "Arbitrum", glyph: "A", color: "#28A0F0", decimals: 6 },
  { code: "OP", name: "Optimism", glyph: "O", color: "#FF0420", decimals: 6 },
  { code: "SUI", name: "Sui", glyph: "S", color: "#6FBCF0", decimals: 6 },
  { code: "TON", name: "Toncoin", glyph: "T", color: "#0098EA", decimals: 6 },
  { code: "SHIB", name: "Shiba Inu", glyph: "S", color: "#FFA409", decimals: 0 },
  { code: "PEPE", name: "Pepe", glyph: "P", color: "#4B8B3B", decimals: 0 },
  { code: "DAI", name: "Dai", glyph: "D", color: "#F5AC37", decimals: 2 },
  { code: "UNI", name: "Uniswap", glyph: "U", color: "#FF007A", decimals: 6 },
  { code: "AAVE", name: "Aave", glyph: "A", color: "#B6509E", decimals: 6 },
  { code: "MKR", name: "Maker", glyph: "M", color: "#1AAB9B", decimals: 6 },
  { code: "HBAR", name: "Hedera", glyph: "H", color: "#3A3A3A", decimals: 6 },
  { code: "ICP", name: "Internet Computer", glyph: "I", color: "#29ABE2", decimals: 6 },
  { code: "INJ", name: "Injective", glyph: "I", color: "#00D2FF", decimals: 6 },
  { code: "SEI", name: "Sei", glyph: "S", color: "#9E1F19", decimals: 6 },
  { code: "RNDR", name: "Render", glyph: "R", color: "#FF3D00", decimals: 6 },
  { code: "ALGO", name: "Algorand", glyph: "A", color: "#1B1B1B", decimals: 6 },
  { code: "VET", name: "VeChain", glyph: "V", color: "#15BDFF", decimals: 6 },
  { code: "XTZ", name: "Tezos", glyph: "T", color: "#2C7DF7", decimals: 6 },
];

export const CRYPTO_BY_CODE = Object.fromEntries(CRYPTO_CATALOG.map((coin) => [coin.code, coin]));

export const cryptoDecimals = (code) => CRYPTO_BY_CODE[String(code || "").toUpperCase()]?.decimals ?? 8;