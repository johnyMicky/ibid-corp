import {
  collection,
  doc,
  getDoc,
  getDocs,
  getCountFromServer,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where as fsWhere,
  orderBy as fsOrderBy,
  limit as fsLimit,
  startAfter,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "./client";
import { COLLECTIONS, STAFF_ONLY_FIELDS, splitStaffFields } from "./collections";

/**
 * Firestore data layer, shaped like the Base44 entity API so the 98 server
 * functions and the components port mechanically:
 *
 *   list("cases", { where: { client_email, status: { $in: [...] } }, orderBy: "-created_date", limit: 20 })
 *   getOne("cases", id) · create("messages", data) · update("cases", id, patch) · remove(...)
 *
 * Everything goes through Firestore security rules: this layer never bypasses them.
 * Staff-only fields are split out automatically on write.
 */

const OPERATORS = {
  $in: "in",
  $nin: "not-in",
  $gt: ">",
  $gte: ">=",
  $lt: "<",
  $lte: "<=",
  $ne: "!=",
  $arrayContains: "array-contains",
  $arrayContainsAny: "array-contains-any",
};

/** Firestore has no regex or $exists: those are filtered after the read. */
function buildQuery(name, { where = {}, orderBy = "-created_date", limit = 50, after = null } = {}) {
  const constraints = [];
  const post = [];

  for (const [field, value] of Object.entries(where)) {
    const isOperatorObject =
      value && typeof value === "object" && !Array.isArray(value) && !(value instanceof Date);

    if (!isOperatorObject) {
      constraints.push(fsWhere(field, "==", value));
      continue;
    }

    for (const [operator, operand] of Object.entries(value)) {
      if (operator === "$exists") {
        post.push((record) => (operand ? record[field] !== undefined : record[field] === undefined));
        continue;
      }
      if (operator === "$regex") {
        // Firestore supports prefix ranges only; a real regex is applied locally.
        const prefix = String(operand).replace(/[.*+?^${}()|[\]\\]/g, "").replace(/\.\*$/, "");
        constraints.push(fsWhere(field, ">=", prefix), fsWhere(field, "<=", `${prefix}\uf8ff`));
        post.push((record) => new RegExp(operand).test(String(record[field] ?? "")));
        continue;
      }
      if (operator === "$or") {
        throw new Error("$or needs one query per branch: use listMany() and merge the results.");
      }
      const mapped = OPERATORS[operator];
      if (!mapped) throw new Error(`Unsupported operator ${operator}`);
      constraints.push(fsWhere(field, mapped, operand));
    }
  }

  const descending = String(orderBy).startsWith("-");
  const field = descending ? String(orderBy).slice(1) : orderBy;
  if (field) constraints.push(fsOrderBy(field, descending ? "desc" : "asc"));
  constraints.push(fsLimit(limit));
  if (after) constraints.push(startAfter(after));

  return { ref: query(collection(db, name), ...constraints), post };
}

const withId = (snapshot) => ({ id: snapshot.id, ...snapshot.data() });

export async function list(name, options = {}) {
  if (!COLLECTIONS[name]) throw new Error(`Unknown collection ${name}`);
  const { ref, post } = buildQuery(name, options);
  const snapshot = await getDocs(ref);
  const items = snapshot.docs.map(withId).filter((record) => post.every((check) => check(record)));
  return {
    items,
    last: snapshot.docs.at(-1) ?? null,
    has_more: snapshot.size === (options.limit ?? 50),
  };
}

/** Runs several queries (the $or case) and merges, newest first, de-duplicated. */
export async function listMany(name, queries) {
  const pages = await Promise.all(queries.map((options) => list(name, options)));
  const seen = new Map();
  for (const page of pages) for (const item of page.items) seen.set(item.id, item);
  return [...seen.values()].sort((a, b) => toMillis(b.created_date) - toMillis(a.created_date));
}

export async function getOne(name, id) {
  const snapshot = await getDoc(doc(db, name, id));
  return snapshot.exists() ? withId(snapshot) : null;
}

export async function count(name, where = {}) {
  const { ref } = buildQuery(name, { where, orderBy: null, limit: 1 });
  const snapshot = await getCountFromServer(ref);
  return snapshot.data().count;
}

export async function create(name, data) {
  const { safe, internal } = splitStaffFields(name, data);
  const payload = { ...safe, created_date: serverTimestamp(), updated_date: serverTimestamp() };
  const reference = await addDoc(collection(db, name), payload);
  if (internal) await setDoc(doc(db, internalCollection(name), reference.id), internal, { merge: true });
  return { id: reference.id, ...payload };
}

export async function createWithId(name, id, data) {
  const { safe, internal } = splitStaffFields(name, data);
  const payload = { ...safe, created_date: serverTimestamp(), updated_date: serverTimestamp() };
  await setDoc(doc(db, name, id), payload, { merge: true });
  if (internal) await setDoc(doc(db, internalCollection(name), id), internal, { merge: true });
  return { id, ...payload };
}

export async function update(name, id, patch) {
  const { safe, internal } = splitStaffFields(name, patch);
  await updateDoc(doc(db, name, id), { ...safe, updated_date: serverTimestamp() });
  if (internal) await setDoc(doc(db, internalCollection(name), id), internal, { merge: true });
  return { id, ...safe };
}

export async function remove(name, id) {
  await deleteDoc(doc(db, name, id));
  const internal = internalCollection(name);
  if (internal) await deleteDoc(doc(db, internal, id)).catch(() => {});
}

export async function bulkCreate(name, rows) {
  const batch = writeBatch(db);
  const created = [];
  for (const row of rows) {
    const { safe, internal } = splitStaffFields(name, row);
    const reference = doc(collection(db, name));
    batch.set(reference, { ...safe, created_date: serverTimestamp(), updated_date: serverTimestamp() });
    if (internal) batch.set(doc(db, internalCollection(name), reference.id), internal, { merge: true });
    created.push({ id: reference.id, ...row });
  }
  await batch.commit();
  return created;
}

/** Realtime, replacing the Base44 entity subscription. */
export function subscribe(name, options, onChange) {
  const { ref } = buildQuery(name, { ...options, after: null });
  return onSnapshot(ref, (snapshot) => {
    onChange({ type: "snapshot", items: snapshot.docs.map(withId) });
  });
}

function internalCollection(name) {
  return STAFF_ONLY_FIELDS[name]?.collection ?? null;
}

function toMillis(value) {
  if (!value) return 0;
  if (value instanceof Timestamp) return value.toMillis();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

export { Timestamp };