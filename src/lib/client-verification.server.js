// Firebase sends the verification email. The password is used only for the
// freshly provisioned account's Firebase sign-in and is never emailed.
export async function sendClientVerification(email, password, language) {
  const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const apiKey = process.env.FIREBASE_WEB_API_KEY || (emulator ? "emulator" : "");
  if (!apiKey) return false;
  const origin = emulator
    ? `http://${emulator}/identitytoolkit.googleapis.com`
    : "https://identitytoolkit.googleapis.com";
  const locale = { French: "fr", German: "de", Spanish: "es", Italian: "it", Dutch: "nl", Arabic: "ar", Mandarin: "zh-CN" }[language] || "en";
  const request = (action, data) =>
    fetch(`${origin}/v1/accounts:${action}?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Firebase-Locale": locale },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(8000),
    });
  const session = await request("signInWithPassword", { email, password, returnSecureToken: true });
  if (!session.ok) return false;
  const { idToken } = await session.json();
  if (!idToken) return false;
  return (await request("sendOobCode", { requestType: "VERIFY_EMAIL", idToken })).ok;
}
