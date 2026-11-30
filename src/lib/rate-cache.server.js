import { adminDb } from "./firebase-admin.server.js";

export async function lastPublishedRate(id) {
  if (!process.env.FIREBASE_PROJECT_ID && !process.env.FIRESTORE_EMULATOR_HOST) return null;
  return (await adminDb.collection("rateCache").doc(id).get().catch(() => null))?.data() ?? null;
}

export async function savePublishedRate(id, quotation) {
  if (!process.env.FIREBASE_PROJECT_ID && !process.env.FIRESTORE_EMULATOR_HOST) return;
  const ref = adminDb.collection("rateCache").doc(id);
  await adminDb.runTransaction(async (tx) => {
    const current = await tx.get(ref);
    if (!current.exists || current.data().fetchedAt < quotation.fetchedAt) tx.set(ref, quotation);
  }).catch(() => null);
}
