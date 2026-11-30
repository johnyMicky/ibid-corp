import { ASSET_META } from "@/lib/crypto-assets";
import { CRYPTO_BY_CODE } from "@/lib/crypto-catalog";
import { cn } from "@/lib/utils";

// Fiat marks: the currency symbol on a flat badge, so a fiat amount reads as
// clearly as a coin does.
// Fiat marks stay institutional: one graphite badge, the symbol carries the identity.
const FIAT = {
  USD: { glyph: "$", color: "#33404F" },
  EUR: { glyph: "€", color: "#33404F" },
  GBP: { glyph: "£", color: "#33404F" },
};

const fiatMeta = (code) => FIAT[code] || { glyph: (code || "¤").slice(0, 2), color: "#64748B" };

/** The mark of any currency code: a coin for crypto, a symbol badge for fiat. */
export function CurrencyMark({ code, size = 18, className }) {
  const key = String(code || "").toUpperCase();
  const crypto = ASSET_META[key] || CRYPTO_BY_CODE[key];
  const meta = crypto || fiatMeta(key);

  return (
    <span
      aria-hidden="true"
      title={key || undefined}
      className={cn(
        "grid shrink-0 place-items-center font-semibold leading-none text-white",
        crypto ? "rounded-full" : "rounded-[3px]",
        className,
      )}
      style={{
        width: size,
        height: size,
        backgroundColor: meta.color,
        fontSize: Math.max(8, Math.round(size * 0.58)),
      }}
    >
      {meta.glyph}
    </span>
  );
}