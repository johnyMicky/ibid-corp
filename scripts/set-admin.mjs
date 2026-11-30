#!/usr/bin/env node
// Grants the administrator role to one existing Firebase Auth user.
//
//   node scripts/set-admin.mjs you@example.com
//   node scripts/set-admin.mjs you@example.com --revoke
//
// Credentials come from the environment only:
//   GOOGLE_APPLICATION_CREDENTIALS=/secure/serviceAccount.json
//   or FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY
//
// Nothing is hardcoded, and the role lives in a custom claim, which a signed-in
// user cannot write from the browser. The claim is present in the user's next
// ID token (re-sign in, or wait for the hourly refresh).

import { initializeApp, cert, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const email = process.argv.find((arg) => arg.includes("@"));
const revoke = process.argv.includes("--revoke");

if (!email) {
  console.error("Usage: node scripts/set-admin.mjs you@example.com [--revoke]");
  process.exit(1);
}

function initApp() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (projectId && clientEmail && privateKey) {
    return initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), projectId });
  }
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return initializeApp({ credential: applicationDefault() });
  }
  console.error("No credentials found. Set GOOGLE_APPLICATION_CREDENTIALS or the FIREBASE_* variables.");
  process.exit(1);
}

async function main() {
  initApp();
  const auth = getAuth();
  const db = getFirestore();

  const user = await auth.getUserByEmail(email);
  const role = revoke ? "client" : "admin";

  await auth.setCustomUserClaims(user.uid, { ...(user.customClaims ?? {}), role });

  // Keep the Firestore mirror in step so lists and guards agree with the claim.
  await db.collection("users").doc(user.uid).set({ email, role }, { merge: true });
  await db
    .collection("clientProfiles")
    .where("user_email", "==", email)
    .get()
    .then((snapshot) =>
      Promise.all(snapshot.docs.map((doc) => doc.ref.set({ role }, { merge: true }))),
    );

  console.log(`${email} is now ${role}. The user must sign in again for the claim to apply.`);
}

main().catch((error) => {
  console.error(error?.message ?? error);
  process.exit(1);
});