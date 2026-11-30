import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
  confirmPasswordReset,
  signOut,
  onIdTokenChanged,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "./client";

/**
 * Firebase Authentication, shaped like the calls the application already makes.
 *
 * Roles are never written from here: `role` and `status` come from custom claims
 * set by scripts/set-admin.mjs or an admin-only server route. A signed-in user
 * cannot grant itself administrator rights.
 */

const googleProvider = () => {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
};

/** Reads the token result, so claims are fresh after a role change. */
export async function claimsFor(user, force = false) {
  if (!user) return null;
  const result = await user.getIdTokenResult(force);
  return {
    role: result.claims.role ?? "client",
    status: result.claims.status ?? "active",
    emailVerified: result.claims.email_verified ?? user.emailVerified,
  };
}

export function assertActive(claims) {
  if (claims?.status === "suspended") {
    const error = new Error("This account is suspended.");
    error.code = "account/suspended";
    throw error;
  }
}

/** Resolves once Firebase has restored (or rejected) the stored session. */
export function waitForAuth() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  return new Promise((resolve) => {
    const stop = onIdTokenChanged(auth, (user) => {
      stop();
      resolve(user);
    });
  });
}

export async function registerWithEmail({ email, password, fullName }) {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (fullName) await updateProfile(credential.user, { displayName: fullName });
  await sendEmailVerification(credential.user);

  // The profile document is created by the user, with a role the rules pin to
  // "client" and a status pinned to "active".
  await setDoc(
    doc(db, "clientProfiles", credential.user.uid),
    {
      user_email: email,
      full_name: fullName ?? "",
      role: "client",
      status: "active",
      locale: "en",
      preferred_currency: "USD",
      auth_provider: "email",
      created_date: serverTimestamp(),
      updated_date: serverTimestamp(),
    },
    { merge: true },
  );

  return credential.user;
}

export async function loginWithEmail({ email, password }) {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const claims = await claimsFor(credential.user, true);
  assertActive(claims);
  return credential.user;
}

export async function loginWithGoogle() {
  const credential = await signInWithPopup(auth, googleProvider());
  const claims = await claimsFor(credential.user, true);
  assertActive(claims);
  return credential.user;
}

/** Always reports success: the API must not reveal whether an address exists. */
export async function requestPasswordReset(email) {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    if (error?.code !== "auth/user-not-found") throw error;
  }
}

export async function completePasswordReset(oobCode, newPassword) {
  await verifyPasswordResetCode(auth, oobCode);
  await confirmPasswordReset(auth, oobCode, newPassword);
}

export async function resendVerificationEmail() {
  if (!auth.currentUser) throw new Error("Not signed in");
  await sendEmailVerification(auth.currentUser);
}

export async function logout() {
  await signOut(auth);
}

/** The Firestore mirror of the account, used for display and preferences. */
export async function loadProfile(uid) {
  const snapshot = await getDoc(doc(db, "clientProfiles", uid));
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
}

export { onIdTokenChanged };