import { adminAuth, adminDb, FieldValue } from "./firebase-admin.server.js";

const entityNames = new Set([
  "AccountRequest", "AuditLog", "BankAccountRequest", "Branch", "Case", "ClientNote",
  "ClientProfile", "CmsEntry", "CryptoAddress", "CryptoRecord", "DemoBalance",
  "DocumentRecord", "DocumentRequest", "Enquiry", "ExchangeRequest",
  "FiatExchangeRequest", "LinkedAccount", "Message", "Notification",
  "PersonalWalletAddress", "Presence", "ResearchFinding", "StaffAccess", "TeamMember",
  "TransactionRecord", "TypingState", "User",
]);

export const collectionName = (name) =>
  ({ Branch: "branches", Case: "cases", Enquiry: "enquiries", StaffAccess: "staffAccess", Presence: "presence" })[name]
  ?? name[0].toLowerCase() + name.slice(1) + "s";

function matches(row, criteria) {
  return Object.entries(criteria).every(([key, value]) => {
    if (key === "$or") return value.some((branch) => matches(row, branch));
    if (value && typeof value === "object") {
      if ("$nin" in value) return !(Array.isArray(row[key]) ? row[key] : [row[key]]).some((item) => value.$nin.includes(item));
      if ("$in" in value) return value.$in.includes(row[key]);
      if ("$ne" in value) return row[key] !== value.$ne;
    }
    return row[key] === value;
  });
}

function ordered(rows, sort = "-created_date", limit) {
  if (sort) {
    const descending = sort.startsWith("-");
    const field = descending ? sort.slice(1) : sort;
    rows.sort((a, b) => String(a[field] ?? "").localeCompare(String(b[field] ?? "")) * (descending ? -1 : 1));
  }
  return limit == null ? rows : rows.slice(0, limit);
}

const rowFrom = (document) => ({ ...document.data(), id: document.id });

async function userRows(criteria = {}, sort, limit) {
  const users = [];
  if (typeof criteria.email === "string") {
    try {
      users.push(await adminAuth.getUserByEmail(criteria.email));
    } catch (error) {
      if (error.code !== "auth/user-not-found") throw error;
    }
  } else {
    let page;
    do {
      const result = await adminAuth.listUsers(1000, page);
      users.push(...result.users);
      page = result.pageToken;
    } while (page);
  }
  return ordered(users.map((user) => ({
    id: user.uid, email: user.email, full_name: user.displayName, disabled: user.disabled,
    created_date: user.metadata.creationTime ? new Date(user.metadata.creationTime).toISOString() : null,
    last_login: user.metadata.lastSignInTime ? new Date(user.metadata.lastSignInTime).toISOString() : null,
  })).filter((row) => matches(row, criteria)), sort, limit);
}

function entity(name) {
  if (name === "User") return { filter: userRows, list: (sort, limit) => userRows({}, sort, limit) };
  const records = adminDb.collection(collectionName(name));
  const visible = (row) => name !== "CryptoRecord" || !row.removed_at;
  const filter = async (criteria = {}, sort, limit) => {
    if (sort && typeof sort === "object") {
      return { items: await filter(criteria, sort.sort, sort.limit) };
    }
    if (typeof criteria.id === "string") {
      const doc = await records.doc(criteria.id).get();
      return doc.exists && visible(rowFrom(doc)) && matches(rowFrom(doc), criteria) ? [rowFrom(doc)] : [];
    }
    let query = records;
    for (const [field, value] of Object.entries(criteria)) {
      if (!field.startsWith("$") && (value === null || ["string", "number", "boolean"].includes(typeof value))) {
        query = query.where(field, "==", value);
      }
    }
    const snapshots = await query.get();
    return ordered(snapshots.docs.map(rowFrom).filter((row) => visible(row) && matches(row, criteria)), sort, limit);
  };

  const newRecord = (data) => {
    const { id, ...fields } = data;
    const ref = id ? records.doc(id) : records.doc();
    const now = new Date().toISOString();
    return { ref, data: { ...fields, created_date: now, updated_date: now } };
  };

  const changeMany = async (criteria, change) => {
    const rows = await filter(criteria);
    for (let start = 0; start < rows.length; start += 400) {
      const batch = adminDb.batch();
      for (const row of rows.slice(start, start + 400)) change(batch, records.doc(row.id));
      await batch.commit();
    }
    return { count: rows.length };
  };

  return {
    filter,
    list: (sort, limit) => filter({}, sort, limit),
    async get(id) {
      const doc = await records.doc(id).get();
      return doc.exists && visible(rowFrom(doc)) ? rowFrom(doc) : null;
    },
    async create(fields) {
      const record = newRecord(fields);
      await record.ref.create(record.data);
      return { ...record.data, id: record.ref.id };
    },
    async bulkCreate(items) {
      const output = [];
      for (let start = 0; start < items.length; start += 400) {
        const batch = adminDb.batch();
        const chunk = items.slice(start, start + 400).map(newRecord);
        for (const record of chunk) batch.create(record.ref, record.data);
        await batch.commit();
        output.push(...chunk.map(({ ref, data }) => ({ ...data, id: ref.id })));
      }
      return output;
    },
    async update(id, fields) {
      const { id: suppliedId, created_date, ...patch } = fields;
      const ref = records.doc(id);
      await ref.update({ ...patch, updated_date: new Date().toISOString() });
      return rowFrom(await ref.get());
    },
    delete: (id) => records.doc(id).delete(),
    deleteMany: (criteria) => changeMany(criteria, (batch, ref) => batch.delete(ref)),
    updateMany: (criteria, { $set, $push = {} }) => changeMany(criteria, (batch, ref) =>
      batch.update(ref, { ...$set, ...Object.fromEntries(Object.entries($push).map(([key, value]) => [key, FieldValue.arrayUnion(value)])), updated_date: new Date().toISOString() })),
  };
}

export const entities = new Proxy(Object.create(null), {
  get(target, name) {
    if (!entityNames.has(name)) return undefined;
    return target[name] ??= entity(name);
  },
});

export function servicesFor(request) {
  let session;
  async function me() {
    if (!session) session = readSession(request);
    return session;
  }
  return {
    data: { entities },
    auth: {
      me,
      async updateMe({ full_name }) {
        const user = await me();
        await adminAuth.updateUser(user.id, { displayName: full_name });
      },
    },
  };
}

async function readSession(request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  let identity;
  if (token) {
    try {
      identity = await adminAuth.verifyIdToken(token, true);
    } catch (error) {
      if (!["auth/argument-error", "auth/id-token-expired", "auth/id-token-revoked", "auth/user-disabled", "auth/user-not-found", "auth/invalid-id-token"].includes(error.code)) throw error;
    }
  }
  if (!identity?.email) throw Object.assign(new Error("Unauthorized"), { status: 401 });
  const email = identity.email.toLowerCase();
  const [profiles, grants] = await Promise.all([
    entities.ClientProfile.filter({ user_email: email }),
    entities.StaffAccess.filter({ user_email: email }),
  ]);
  // A self-registered client has a profile whose document id is their own uid, so
  // either identifier binds the file. Email verification no longer blocks a
  // session: a client may sign in as soon as registration finishes.
  const bound = profiles.find((profile) => profile.auth_uid === identity.uid || profile.id === identity.uid);
  if (!bound && (profiles.some((profile) => profile.auth_uid) || grants.length)) {
    throw Object.assign(new Error("Account verification required"), { status: 403 });
  }
  if (profiles.some((profile) => profile.archived || profile.status === "suspended")) {
    throw Object.assign(new Error("Account suspended"), { status: 403 });
  }
  return {
    id: identity.uid, email, full_name: identity.name,
    is_demo: Boolean((bound || profiles[0])?.is_demo),
    role: bound ? grants.find((grant) => grant.auth_uid === identity.uid)?.role ?? "client" : "client",
  };
}
