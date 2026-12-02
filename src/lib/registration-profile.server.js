import { adminDb } from "./firebase-admin.server.js";

// Registration can finish in Firebase Auth before the client completes their
// profile. Keep one CRM file across that gap and preserve imported profiles.
export async function ensureRegistrationProfile(user, details = {}) {
  const email = user.email?.trim().toLowerCase();
  if (!email || !user.id) return null;

  const profiles = adminDb.collection("clientProfiles");
  const profile = profiles.doc(user.id);
  const grant = adminDb.collection("staffAccess");
  return adminDb.runTransaction(async (transaction) => {
    const [byId, byEmail, grants] = await Promise.all([
      transaction.get(profile),
      transaction.get(profiles.where("user_email", "==", email).limit(1)),
      transaction.get(grant.where("user_email", "==", email).limit(1)),
    ]);
    const existing = byId.exists ? byId : byEmail.docs[0];
    if (existing) return { ...existing.data(), id: existing.id };
    if (!grants.empty) return null;

    const now = new Date().toISOString();
    const data = {
      user_email: email,
      full_name: details.full_name || user.full_name || "",
      role: "client",
      status: user.disabled ? "suspended" : "active",
      created_date: user.created_date || now,
      updated_date: now,
      ...details,
    };
    // Keep the email verification check in the sign-in boundary. The CRM file
    // itself does not bind an Auth identity or grant access.
    transaction.create(profile, data);
    return { ...data, id: profile.id };
  });
}
