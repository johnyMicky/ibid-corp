import { isValidPhoneNumber, parsePhoneNumberFromString } from "libphonenumber-js";
import { dialCodeFor } from "@/lib/countries";

// Normalizes a national or international number to E.164. An empty string means
// the number is not valid for the selected country.
export function toE164(phone, country) {
  const value = String(phone ?? "").trim();
  if (!value) return "";
  const parsed = parsePhoneNumberFromString(value, country ? String(country).toUpperCase() : undefined);
  return parsed && parsed.isValid() ? parsed.number : "";
}

export function isValidPhone(phone, country) {
  return Boolean(toE164(phone, country));
}

// Interprets what the user typed or pasted: a full international number moves
// the dialing country to match, a number that repeats the selected dialing code
// has that code removed so it is never stored twice.
export function interpretPhoneInput(raw, country) {
  const value = String(raw ?? "");
  const trimmed = value.trim();

  if (trimmed.startsWith("+")) {
    const parsed = parsePhoneNumberFromString(trimmed);
    if (parsed?.country) return { country: parsed.country, phone: parsed.nationalNumber };
    return { phone: trimmed.slice(1) };
  }

  const dial = dialCodeFor(country);
  if (dial && value.startsWith(dial) && value.length > dial.length && isValidPhoneNumber(value.slice(dial.length), country)) {
    return { phone: value.slice(dial.length) };
  }

  return { phone: value };
}

// A stored E.164 value split back into the parts the form edits.
export function splitE164(value) {
  const parsed = parsePhoneNumberFromString(String(value ?? "").trim());
  if (!parsed) return { country: "", phone: String(value ?? "") };
  return { country: parsed.country || "", phone: parsed.nationalNumber || "" };
}