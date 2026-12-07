import { createHash } from "node:crypto";
import { adminDb } from "./firebase-admin.server.js";

export async function limitRequest(scope, key, max) {
  const timeWindow = Math.floor(Date.now() / 600000);
  const id = createHash("sha256").update(`${scope}:${key}:${timeWindow}`).digest("hex");
  const record = adminDb.collection("requestLimits").doc(id);
  await adminDb.runTransaction(async (transaction) => {
    const count = (await transaction.get(record)).data()?.count ?? 0;
    if (count >= max) throw Object.assign(new Error("Too many requests. Try again later."), { status: 429 });
    transaction.set(record, { count: count + 1, expiresAt: new Date((timeWindow + 2) * 600000) });
  });
}

