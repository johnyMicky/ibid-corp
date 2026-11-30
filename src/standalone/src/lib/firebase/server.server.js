import { initializeApp, getApps, cert, applicationDefault } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { getStorage } from "firebase-admin/storage";

/**
 * Server layer for the independent app. Replaces `context.getBase44()` and
 * `asServiceRole`: the Admin SDK bypasses security rules, so every handler must
 * authenticate the caller first and scope every query to what that caller owns.
 *
 * Credentials come from the environment only (never committed):
 *   FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
 * or GOOGLE_APPLICATION_CREDENTIALS for local work.
 */

function init() {
  if (getApps().length) return getApps()[0];

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (projectId && clientEmail && privateKey) {
    return initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), projectId });
  }
  return initializeApp({ credential: applicationDefault(), ...(projectId ? { projectId } : {}) });
}

const app = init();

export const adminDb = getFirestore(app);
export const adminAuth = getAuth(app);
export const adminStorage = getStorage(app);
export { FieldValue };

const unauthorized = (message = "Unauthorized") =>
  Object.assign(new Error(message), { status: 401, code: "UNAUTHORIZED" });

const forbidden = (message = "Forbidden") =>
  Object.assign(new Error(message), { status: 403, code: "FORBIDDEN" });

/** Verifies the Bearer token on an incoming request and returns the caller. */
export async function authenticate(request) {
  const header = request?.headers?.get?.("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;

  try {
    const decoded = await adminAuth.verifyIdToken(token, true);
    return {
      uid: decoded.uid,
      email: decoded.email,
      role: decoded.role ?? "client",
      status: decoded.status ?? "active",
      claims: decoded,
    };
  } catch {
    return null;
  }
}

/** Throws 401 for anonymous callers and 403 for suspended accounts. */
export async function requireUser(request) {
  const user = await authenticate(request);
  if (!user) throw unauthorized();
  if (user.status === "suspended") throw forbidden("Account suspended");
  return user;
}

/** Throws 403 unless the caller carries the admin claim. */
export async function requireAdmin(request) {
  const user = await requireUser(request);
  if (user.role !== "admin") throw forbidden();
  return user;
}

/** A client may only ever reach records carrying its own email. */
export function assertOwner(user, record, ownerField = "client_email") {
  if (user.role === "admin") return record;
  if (!record || record[ownerField] !== user.email) throw forbidden();
  return record;
}

/** Scopes a query so a non-admin only ever sees its own documents. */
export function scopeQuery(user, ownerField = "client_email") {
  return user.role === "admin" ? {} : { [ownerField]: user.email };
}

/** Append-only audit trail. Only the server writes it. */
export async function writeAudit({ actor, action, entity_type, entity_id, detail, case_id, client_email, client_visible = true }) {
  await adminDb.collection("auditLogs").add({
    actor_email: actor?.email ?? "system",
    actor_role: actor?.role ?? "system",
    action,
    entity_type: entity_type ?? null,
    entity_id: entity_id ?? null,
    detail: detail ?? null,
    case_id: case_id ?? null,
    client_email: client_email ?? null,
    client_visible,
    created_date: FieldValue.serverTimestamp(),
  });
}

/** A short-lived download link for a private file, for a caller allowed to see it. */
export async function signedUrlFor(storagePath, expiresInMinutes = 5) {
  const [url] = await adminStorage.bucket().file(storagePath).getSignedUrl({
    action: "read",
    expires: Date.now() + expiresInMinutes * 60 * 1000,
  });
  return url;
}

/** Server-side check of a file path's owner, before signing anything. */
export function assertPathAccess(user, storagePath) {
  if (user.role === "admin") return;
  const owner = storagePath.split("/")[1];
  if (storagePath.startsWith(`clients/${owner}/`) && owner === user.uid) return;
  throw forbidden("This file belongs to another account");
}