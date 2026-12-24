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
    if (existing) {
      // Bind the identity on a file that was imported before the account existed,
      // so the client is recognised on their very next request.
      if (!existing.data().auth_uid) transaction.update(existing.ref, { auth_uid: user.id });
      return { ...existing.data(), id: existing.id, auth_uid: user.id };
    }
    if (!grants.empty) return null;

    const now = new Date().toISOString();
    const data = {
      user_email: email,
      auth_uid: user.id,
      full_name: details.full_name || user.full_name || "",
      role: "client",
      status: user.disabled ? "suspended" : "active",
      created_date: user.created_date || now,
      updated_date: now,
      ...details,
    };
    // The file is bound to the Auth identity straight away. Email verification
    // still arrives, but it is no longer a condition of signing in.
    transaction.create(profile, data);
    return { ...data, id: profile.id };
  });
}
