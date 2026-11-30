// Countries whose banks issue an IBAN. Everywhere else the account is opened
// with a domestic account number plus a BIC / SWIFT code.
const IBAN_COUNTRIES = new Set(
  [
    "AD", "AE", "AL", "AT", "AZ", "BA", "BE", "BG", "BH", "BI", "BR", "BY", "CH", "CR", "CY", "CZ",
    "DE", "DJ", "DK", "DO", "EE", "EG", "ES", "FI", "FO", "FR", "GB", "GE", "GI", "GL", "GR", "GT",
    "HR", "HU", "IE", "IL", "IQ", "IS", "IT", "JO", "KW", "KZ", "LB", "LC", "LI", "LT", "LU", "LV",
    "LY", "MC", "MD", "ME", "MK", "MN", "MR", "MT", "MU", "NI", "NL", "NO", "OM", "PK", "PL", "PS",
    "PT", "QA", "RO", "RS", "RU", "SA", "SC", "SD", "SE", "SI", "SK", "SM", "SO", "ST", "SV", "TL",
    "TN", "TR", "UA", "VA", "VG", "XK", "YT",
  ].map((code) => code),
);

const iso = (country) => String(country || "").trim().toUpperCase();

/** "iban" for countries that issue an IBAN, "swift" for account number + BIC/SWIFT. */
export function bankSchemeFor(country) {
  return IBAN_COUNTRIES.has(iso(country)) ? "iban" : "swift";
}

/** The UK and Ireland also quote a sort code alongside the account number. */
export function usesSortCode(country) {
  return iso(country) === "GB" || iso(country) === "IE";
}