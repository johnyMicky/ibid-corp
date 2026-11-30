import { detectVisitorLocale } from "@/lib/geo-fns";
import { LANGUAGE_STORAGE_KEY, SUPPORTED_LANGUAGES } from "@/lib/language";

// One detection per page load in the browser; never cached on the server, where
// a module-level value would be shared between visitors.
let cached = null;

// The language the very first render uses: the visitor's own choice when one is
// stored, otherwise their IP country. Never throws, always answers.
export async function resolveVisitorLanguage() {
  if (typeof window === "undefined") {
    const result = await detectVisitorLocale().catch(() => null);
    return result?.locale || "en";
  }

  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (SUPPORTED_LANGUAGES.includes(stored)) return stored;
  } catch {
    /* storage unavailable: fall through to detection */
  }

  if (cached) return cached;
  const result = await detectVisitorLocale().catch(() => null);
  cached = SUPPORTED_LANGUAGES.includes(result?.locale) ? result.locale : "en";
  return cached;
}