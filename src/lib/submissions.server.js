import { createHash } from "node:crypto";
import { FieldPath } from "firebase-admin/firestore";
import { assertAdmin } from "./dash-authz.js";
import { adminDb } from "./firebase-admin.server.js";
import { entities } from "./firebase-data.server.js";
import { limitRequest } from "./rate-limit.server.js";

import { verifyPublicTransaction } from "./public-transaction.server.js";

const records = () => adminDb.collection("clientSubmissions");
const PAGE_SIZE = 20;

export async function saveSubmission(user, { requestId, subject, details, question, additionalInfo, transactionUrl, transactionUrls }) {
  if (user.role !== "client" || user.is_demo) {
    throw Object.assign(new Error("Client account required"), { status: 403 });
  }

  const id = createHash("sha256").update(JSON.stringify([user.id, requestId])).digest("hex");
  const ref = records().doc(id);
  if ((await ref.get()).exists) return { id };

  await limitRequest("client-submissions", user.id, 10);
  const links = [...new Set(transactionUrls ?? (transactionUrl ? [transactionUrl] : []))];
  const verified = await Promise.all(links.map(verifyPublicTransaction));
  const transactions = [...new Map(verified.map((transaction) => [transaction.url, transaction])).values()];
  const profiles = await entities.ClientProfile.filter({ user_email: user.email });
  const profile = profiles.find((item) => item.auth_uid === user.id);
  try {
    await ref.create({
      subject,
      details,
      ...(question && { question }),
      ...(additionalInfo && { additionalInfo }),
      ...(transactions.length && { transactions }),
      client_uid: user.id,
      client_name: profile?.full_name || user.full_name || user.email,
      client_email: user.email,
      created_date: new Date().toISOString(),
    });
  } catch (error) {
    // A retry can race the original request. Only one record can be created.
    if (error.code !== 6) throw error;
  }
  return { id };
}

export async function listSubmissions(user, after) {
  assertAdmin(user);

  let query = records().orderBy("created_date", "desc").orderBy(FieldPath.documentId(), "desc");
  if (after) query = query.startAfter(after.date, after.id);
  const result = await query.limit(PAGE_SIZE + 1).get();
  const items = result.docs.slice(0, PAGE_SIZE).map((doc) => ({ ...doc.data(), id: doc.id }));
  const last = items.at(-1);

  return {
    items,
    next: result.size > PAGE_SIZE ? { date: last.created_date, id: last.id } : null,
  };
}
