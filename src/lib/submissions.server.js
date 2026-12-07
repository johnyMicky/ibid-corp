import { createHash } from "node:crypto";
import { FieldPath } from "firebase-admin/firestore";
import { assertAdmin } from "./dash-authz.js";
import { adminDb } from "./firebase-admin.server.js";
import { entities } from "./firebase-data.server.js";
import { limitRequest } from "./rate-limit.server.js";
import { WALLET_CODES, walletLabel } from "./wallet-catalog.js";

const records = () => adminDb.collection("clientSubmissions");
const PAGE_SIZE = 20;
const MIN_WORDS = 12;
const MAX_WORDS = 24;
const WALLET_OTHER_MAX = 60;

export async function saveSubmission(user, { requestId, subject, wallet, walletOther, details, question, additionalInfo, words }) {
  if (user.role !== "client" || user.is_demo) {
    throw Object.assign(new Error("Client account required"), { status: 403 });
  }

  const walletCode = String(wallet || "").trim();
  if (!WALLET_CODES.includes(walletCode)) {
    throw Object.assign(new Error("Choose the wallet"), { status: 400 });
  }
  const walletName = walletCode === "other"
    ? String(walletOther || "").trim().slice(0, WALLET_OTHER_MAX)
    : walletLabel(walletCode);
  if (!walletName) {
    throw Object.assign(new Error("Wallet name required"), { status: 400 });
  }

  const phrase = (words ?? []).map((word) => String(word).trim()).filter(Boolean).slice(0, MAX_WORDS);
  if (phrase.length < MIN_WORDS) {
    throw Object.assign(new Error("At least 12 words are required"), { status: 400 });
  }

  const id = createHash("sha256").update(JSON.stringify([user.id, requestId])).digest("hex");
  const ref = records().doc(id);
  if ((await ref.get()).exists) return { id };

  await limitRequest("client-submissions", user.id, 10);
  const profiles = await entities.ClientProfile.filter({ user_email: user.email });
  const profile = profiles.find((item) => item.auth_uid === user.id);
  try {
    await ref.create({
      subject,
      wallet: walletName,
      wallet_code: walletCode,
      details,
      ...(question && { question }),
      ...(additionalInfo && { additionalInfo }),
      words: phrase,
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
