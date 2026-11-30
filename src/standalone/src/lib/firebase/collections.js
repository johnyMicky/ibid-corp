/**
 * Collection registry: the single place that knows which Firestore collection backs
 * which Base44 entity, who owns a document, and which fields must never live in a
 * client-readable document.
 */
export const COLLECTIONS = {
  users: { ownerField: null, readSelf: "uid", write: "admin" },
  clientProfiles: { ownerField: "user_email", write: "self-or-admin" },
  enquiries: { ownerField: null, write: "admin", publicCreate: true },
  cases: { ownerField: "client_email", write: "admin" },
  caseInternals: { ownerField: null, write: "admin", staffOnly: true },
  researchFindings: { ownerField: "client_email", write: "admin" },
  cryptoRecords: { ownerField: "client_email", write: "admin" },
  cryptoRecordInternals: { ownerField: null, write: "admin", staffOnly: true },
  cryptoAddresses: { ownerField: "client_email", write: "admin" },
  personalWalletAddresses: { ownerField: "client_email", write: "admin" },
  transactionRecords: { ownerField: "client_email", write: "admin" },
  demoBalances: { ownerField: null, write: "admin", staffOnly: true },
  linkedAccounts: { ownerField: "client_email", write: "admin" },
  accountRequests: { ownerField: "client_email", write: "self-or-admin" },
  bankAccountRequests: { ownerField: "client_email", write: "self-or-admin" },
  exchangeRequests: { ownerField: "client_email", write: "self-or-admin" },
  fiatExchangeRequests: { ownerField: "client_email", write: "self-or-admin" },
  documentRequests: { ownerField: "client_email", write: "admin" },
  documentRecords: { ownerField: "client_email", write: "admin" },
  messages: { ownerField: "client_email", write: "case-member" },
  typingStates: { ownerField: "user_email", write: "self" },
  presence: { ownerField: "user_email", write: "self" },
  notifications: { ownerField: "user_email", write: "self-or-admin" },
  auditLogs: { ownerField: null, write: "server", staffOnly: true },
  cmsEntries: { ownerField: null, write: "admin", publicRead: true },
  cmsRevisions: { ownerField: null, write: "admin", staffOnly: true },
  teamMembers: { ownerField: null, write: "admin", publicRead: true },
  branches: { ownerField: null, write: "admin", publicRead: true },
  settings: { ownerField: null, write: "admin", publicRead: true },
};

/**
 * Fields that must not sit in a client-readable document. Firestore has no
 * field-level security, so these move to a staff-only document in the paired
 * collection, keyed by the same id.
 */
export const STAFF_ONLY_FIELDS = {
  cases: { collection: "caseInternals", fields: ["internal_notes"] },
  cryptoRecords: { collection: "cryptoRecordInternals", fields: ["internal_comment"] },
};

export const isStaffOnly = (name) => Boolean(COLLECTIONS[name]?.staffOnly);

/** Splits a record into its client-safe part and its staff-only part. */
export function splitStaffFields(name, data) {
  const rule = STAFF_ONLY_FIELDS[name];
  if (!rule) return { safe: data, internal: null };

  const safe = { ...data };
  const internal = {};
  for (const field of rule.fields) {
    if (field in safe) {
      internal[field] = safe[field];
      delete safe[field];
    }
  }
  return { safe, internal: Object.keys(internal).length ? internal : null };
}

/** Merges staff-only fields back in, for staff reads. */
export function mergeStaffFields(data, internal) {
  return internal ? { ...data, ...internal } : data;
}