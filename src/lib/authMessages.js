// Maps the platform's auth errors onto translated messages, falling back to the
// server's own wording when it carries detail the UI cannot guess.
export function translateAuthError(error, t) {
  const message = error?.message || "";
  const normalized = message.toLowerCase();

  if (
    normalized.includes("invalid login") ||
    normalized.includes("invalid credentials") ||
    normalized.includes("incorrect password") ||
    normalized.includes("invalid email or password")
  ) {
    return t("auth.invalidCredentials");
  }

  return message || t("auth.genericError");
}

// The OAuth provider returns to the app with ?error=… when the visitor cancels or
// the consent screen fails. Returns the i18n key for that case, or null.
export function oauthErrorKey() {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const error = params.get("error") || params.get("error_code");
  if (!error) return null;
  return error === "access_denied" ? "auth.googleCancelled" : "auth.googleError";
}