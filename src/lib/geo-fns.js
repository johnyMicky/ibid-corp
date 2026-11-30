import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { LANGUAGE_COOKIE, SUPPORTED_LANGUAGES } from "@/lib/language";

// Germany and France are served in their own language; every other country,
// and every failed detection, falls back to English.
const LOCALE_BY_COUNTRY = { DE: "de", FR: "fr" };

function readCookie(header, name) {
  if (!header) return "";
  const found = String(header)
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return found ? decodeURIComponent(found.slice(name.length + 1)) : "";
}

// IP country detection from the hosting infrastructure (Cloudflare's
// cf-ipcountry, with the other common edge headers as alternatives). No browser
// location permission is ever requested.
export const detectVisitorLocale = createServerFn({ method: "GET" }).handler(() => {
  const headers = getRequest()?.headers;

  // A language the visitor chose themselves always wins over detection.
  const manual = readCookie(headers?.get("cookie"), LANGUAGE_COOKIE);
  if (SUPPORTED_LANGUAGES.includes(manual)) {
    return { locale: manual, source: "manual", country: "" };
  }

  const header =
    headers?.get("cf-ipcountry") ||
    headers?.get("x-vercel-ip-country") ||
    headers?.get("x-country-code") ||
    "";
  const iso = String(header).trim().toUpperCase();
  const country = /^[A-Z]{2}$/.test(iso) ? iso : "";

  return { locale: LOCALE_BY_COUNTRY[country] || "en", source: country ? "country" : "default", country };
});