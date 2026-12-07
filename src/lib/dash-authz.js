// Shared authorization helpers for the dashboards. Pure functions: the Base44
// client is passed in, so this module is safe to import anywhere.

export const STAFF_ROLES = ["agent", "admin", "super_admin"];
export const ADMIN_ROLES = ["admin", "super_admin"];

export const normalizeEmail = (value) => String(value || "").trim().toLowerCase();

const forbidden = (message = "Forbidden") => {
  const error = new Error(message);
  error.status = 403;
  return error;
};

/**
 * Who is calling: their platform user, their application profile and the role
 * that profile grants. A platform administrator without a profile is treated as
 * an administrator, never as a client.
 */
export async function resolveActor(services, user) {
  const db = services.data;
  const profiles = await db.entities.ClientProfile.filter({ user_email: normalizeEmail(user.email) });
  const profile = profiles.find((item) => item.auth_uid === user.id) || profiles[0] || null;
  const role = STAFF_ROLES.includes(user.role) ? user.role : "client";
  const isOwner = role === "super_admin";

  return {
    user,
    profile,
    email: normalizeEmail(user.email),
    name: profile?.full_name || user.full_name || user.email,
    role,
    status: profile?.status || "active",
    isStaff: STAFF_ROLES.includes(role),
    isAdmin: ADMIN_ROLES.includes(role),
    isSuper: role === "super_admin",
    isOwner,
  };
}

export async function assertClientAccess(db, actor, value) {
  const email = normalizeEmail(value);
  if (!email) throw forbidden();
  if (actor.isAdmin || email === actor.email) return;
  if (actor.role === "agent") {
    const assignments = await db.entities.ClientProfile.filter({ user_email: email, assigned_agent_email: actor.email });
    if (assignments.some((profile) => !profile.archived && profile.role === "client")) return;
  }
  throw forbidden("Client is outside your assignment");
}

export function assertStaff(actor) {
  if (!STAFF_ROLES.includes(actor.role)) throw forbidden("Staff access required");
}

export function assertAdmin(actor) {
  if (!ADMIN_ROLES.includes(actor.role)) throw forbidden("Administrator access required");
}

export function assertActive(actor) {
  if (actor.status === "suspended") throw forbidden("Account suspended");
}

/**
 * The same suspension check for a flow that only has the caller's email: it reads
 * the profile state the desk sets, so a suspended client cannot keep submitting
 * requests through an endpoint the UI already hides.
 */
export async function assertAccountActive(db, email) {
  const rows = await db.entities.ClientProfile
    .filter({ user_email: email })
    .catch(() => []);
  if (rows[0]?.status === "suspended") throw forbidden("Account suspended");
}

/** The case filter a caller is allowed to see. */
export function caseFilterFor(actor) {
  if (ADMIN_ROLES.includes(actor.role)) return {};
  if (actor.role === "agent") return { agent_email: actor.email };
  return { client_email: actor.email };
}

export function canSeeCase(actor, record) {
  if (!record) return false;
  if (ADMIN_ROLES.includes(actor.role)) return true;
  if (actor.role === "agent") return normalizeEmail(record.agent_email) === actor.email;
  return normalizeEmail(record.client_email) === actor.email;
}

export function canManageCase(actor, record) {
  if (!record) return false;
  if (ADMIN_ROLES.includes(actor.role)) return true;
  return actor.role === "agent" && normalizeEmail(record.agent_email) === actor.email;
}

/** Internal staff notes never leave the server for a client session. */
export function forClient(record) {
  if (!record) return null;
  const { internal_notes, ...rest } = record;
  return rest;
}

export function clientResearchRecord(record) {
  const { internal_comment, trading_history, illustrative_scenario, ...visible } = record;
  return {
    ...visible,
    trading_history: record.is_demo || (record.trading_history_verified && !record.trading_history_simulated) ? trading_history ?? [] : [],
  };
}

export function visibleCase(actor, record) {
  return actor.isStaff ? record : forClient(record);
}

export async function writeAudit(db, actor, entry) {
  try {
    await db.entities.AuditLog.create({
      actor_email: actor.email,
      actor_role: actor.role,
      action: entry.action,
      entity_type: entry.entity_type || "",
      entity_id: entry.entity_id || "",
      detail: entry.detail || "",
      case_id: entry.case_id || "",
      client_email: entry.client_email || "",
      client_visible: entry.client_visible !== false,
      is_demo: !!entry.is_demo,
      previous_value: entry.previous_value || "",
      new_value: entry.new_value || "",
      reason: entry.reason || "",
      evidence_uri: entry.evidence_uri || "",
    });
  } catch {
    /* the audit trail must never break the operation it records */
  }
}

export async function pushNotification(db, email, payload) {
  if (!email) return;
  try {
    await db.entities.Notification.create({
      user_email: normalizeEmail(email),
      title: payload.title,
      body: payload.body || "",
      type: payload.type || "info",
      link: payload.link || "",
      read: false,
      is_demo: !!payload.is_demo,
    });
  } catch {
    /* notifications are best effort */
  }
}

export const sortNewest = (rows) =>
  [...rows].sort((a, b) => String(b.created_date || "").localeCompare(String(a.created_date || "")));

export function paginate(rows, page = 1, pageSize = 10) {
  const total = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(Math.max(1, Number(page) || 1), total);
  return {
    items: rows.slice((current - 1) * pageSize, current * pageSize),
    page: current,
    total,
    count: rows.length,
    pageSize,
  };
}

export const matches = (needle, values) => {
  const query = String(needle || "").trim().toLowerCase();
  if (!query) return true;
  return values.some((value) => String(value || "").toLowerCase().includes(query));
};

export function reference(prefix = "RC") {
  const year = new Date().getUTCFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${suffix}`;
}