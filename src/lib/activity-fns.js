import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertAdmin, canSeeCase, normalizeEmail, resolveActor, writeAudit } from "@/lib/dash-authz";

// A session counts as online for 90 seconds after its last authenticated
// heartbeat. A gap longer than 30 minutes starts a new session.
const ONLINE_WINDOW_MS = 90 * 1000;
const SESSION_GAP_MS = 30 * 60 * 1000;
const TYPING_WINDOW_MS = 8 * 1000;

const actorFor = async (context) => {
  const services = context.getServices();
  return { services, db: services.data, actor: await resolveActor(services, context.user) };
};

const ms = (value) => {
  const time = value ? new Date(value).getTime() : 0;
  return Number.isFinite(time) ? time : 0;
};

const startOfToday = () => {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
};

const startOfMonth = () => {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
};

/** Records that the signed-in account is present. Called by the dashboard every 30 seconds. */
export const heartbeat = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ path: z.string().max(300).optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const now = new Date().toISOString();
    const rows = await db.entities.Presence.filter({ user_email: actor.email });
    const record = rows[0];

    if (!record) {
      await db.entities.Presence.create({
        user_email: actor.email,
        last_seen: now,
        last_login: now,
        login_count: 1,
        last_path: data.path || "",
      });
      return { ok: true, last_seen: now };
    }

    const gap = Date.now() - ms(record.last_seen);
    const patch = { last_seen: now, last_path: data.path || record.last_path || "" };
    if (!record.last_seen || gap > SESSION_GAP_MS) {
      patch.last_login = now;
      patch.login_count = (record.login_count || 0) + 1;
    }
    await db.entities.Presence.update(record.id, patch);
    return { ok: true, last_seen: now };
  });

/** Presence and activity table for the administration panel. */
export const getUserActivity = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      q: z.string().optional(),
      presence: z.enum(["all", "online", "offline"]).optional(),
      active: z.enum(["all", "today", "7d", "30d"]).optional(),
      country: z.string().optional(),
      language: z.string().optional(),
      status: z.string().optional(),
      registered: z.enum(["all", "today", "7d", "30d"]).optional(),
      sort: z.enum(["name", "email", "created", "lastSeen", "status"]).optional(),
      dir: z.enum(["asc", "desc"]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);

    const [users, profiles, presences] = await Promise.all([
      db.entities.User.list(),
      db.entities.ClientProfile.filter({}),
      db.entities.Presence.filter({}),
    ]);

    const profileFor = (email) => profiles.find((item) => normalizeEmail(item.user_email) === email) || null;
    const presenceFor = (email) => presences.find((item) => normalizeEmail(item.user_email) === email) || null;
    const now = Date.now();

    const rows = users
      .filter((user) => !user.is_service)
      .map((user) => {
        const email = normalizeEmail(user.email);
        const profile = profileFor(email);
        const presence = presenceFor(email);
        const lastSeen = presence?.last_seen || "";
        return {
          id: profile?.id || user.id,
          userId: user.id,
          full_name: profile?.full_name || user.full_name || "",
          email,
          phone: profile?.phone || "",
          country: profile?.country || "",
          locale: profile?.locale || "",
          auth_provider: profile?.auth_provider || "unknown",
          role: profile?.role || (user.role === "admin" ? "admin" : "client"),
          status: profile?.status || "active",
          assigned_agent_email: profile?.assigned_agent_email || "",
          created_date: user.created_date || profile?.created_date || "",
          last_seen: lastSeen,
          last_login: presence?.last_login || "",
          online: lastSeen ? now - ms(lastSeen) <= ONLINE_WINDOW_MS : false,
          is_demo: !!profile?.is_demo,
        };
      });

    const clients = rows.filter((row) => (row.role || "client") === "client");
    const online = rows.filter((row) => row.online);
    const activeSince = (window) =>
      rows.filter((row) => {
        const time = ms(row.last_seen);
        if (!time) return false;
        if (window === "today") return time >= startOfToday();
        if (window === "7d") return now - time <= 7 * 24 * 60 * 60 * 1000;
        return now - time <= 30 * 24 * 60 * 60 * 1000;
      }).length;

    const stats = {
      totalClients: clients.length,
      totalUsers: rows.length,
      online: online.length,
      offline: rows.length - online.length,
      activeToday: activeSince("today"),
      active7d: activeSince("7d"),
      active30d: activeSince("30d"),
      newToday: rows.filter((row) => ms(row.created_date) >= startOfToday()).length,
      newMonth: rows.filter((row) => ms(row.created_date) >= startOfMonth()).length,
      staff: rows.length - clients.length,
    };

    const needle = String(data.q || "").trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (needle && ![row.full_name, row.email, row.phone, row.country].some((value) => String(value || "").toLowerCase().includes(needle))) {
        return false;
      }
      if (data.presence === "online" && !row.online) return false;
      if (data.presence === "offline" && row.online) return false;
      if (data.status && row.status !== data.status) return false;
      if (data.country && row.country !== data.country) return false;
      if (data.language && row.locale !== data.language) return false;
      if (data.active && data.active !== "all") {
        const time = ms(row.last_seen);
        const windowMs = data.active === "today" ? null : (data.active === "7d" ? 7 : 30) * 24 * 60 * 60 * 1000;
        if (!time) return false;
        if (windowMs === null ? time < startOfToday() : now - time > windowMs) return false;
      }
      if (data.registered && data.registered !== "all") {
        const created = ms(row.created_date);
        const windowMs = data.registered === "today" ? null : (data.registered === "7d" ? 7 : 30) * 24 * 60 * 60 * 1000;
        if (!created) return false;
        if (windowMs === null ? created < startOfToday() : now - created > windowMs) return false;
      }
      return true;
    });

    const sort = data.sort || "created";
    const dir = data.dir || "desc";
    const factor = dir === "asc" ? 1 : -1;
    const sorted = [...filtered].sort((a, b) => {
      if (sort === "lastSeen") return (ms(a.last_seen) - ms(b.last_seen)) * factor;
      if (sort === "created") return (ms(a.created_date) - ms(b.created_date)) * factor;
      if (sort === "status") return String(a.status).localeCompare(String(b.status)) * factor;
      if (sort === "email") return String(a.email).localeCompare(String(b.email)) * factor;
      return String(a.full_name || a.email).localeCompare(String(b.full_name || b.email)) * factor;
    });

    return {
      stats,
      rows: sorted,
      countries: [...new Set(rows.map((row) => row.country).filter(Boolean))].sort(),
      languages: [...new Set(rows.map((row) => row.locale).filter(Boolean))].sort(),
      generatedAt: new Date().toISOString(),
    };
  });

/** Typing indicator: who else is writing in this conversation right now. */
export const getTyping = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ caseId: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const matter = await db.entities.Case.get(data.caseId).catch(() => null);
    if (!canSeeCase(actor, matter)) throw Object.assign(new Error("Forbidden"), { status: 403 });
    const rows = await db.entities.TypingState.filter({ case_id: data.caseId });
    const now = Date.now();
    return rows
      .filter((row) => normalizeEmail(row.user_email) !== actor.email && now - ms(row.at) <= TYPING_WINDOW_MS)
      .map((row) => ({ name: row.user_name || row.user_email, email: row.user_email }));
  });

export const touchTyping = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ caseId: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const matter = await db.entities.Case.get(data.caseId).catch(() => null);
    if (!canSeeCase(actor, matter)) throw Object.assign(new Error("Forbidden"), { status: 403 });
    const at = new Date().toISOString();
    const rows = await db.entities.TypingState.filter({ case_id: data.caseId, user_email: actor.email });
    if (rows[0]) {
      await db.entities.TypingState.update(rows[0].id, { at, user_name: actor.name });
    } else {
      await db.entities.TypingState.create({
        case_id: data.caseId,
        user_email: actor.email,
        user_name: actor.name,
        at,
      });
    }
    return { ok: true };
  });

/**
 * Records that an administrator asked the authentication provider to send a
 * password reset. The provider sends the mail; no password is ever handled here.
 */
export const recordPasswordReset = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ email: z.string().email() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const email = normalizeEmail(data.email);
    const profiles = await db.entities.ClientProfile.filter({ user_email: email });
    if (!profiles[0]) throw Object.assign(new Error("No account for that address"), { status: 404 });

    await writeAudit(db, actor, {
      action: "auth.password_reset",
      entity_type: "ClientProfile",
      entity_id: profiles[0].id,
      detail: `Password reset requested for ${email}`,
      client_email: email,
      is_demo: profiles[0].is_demo,
    });

    await db.entities.Notification.create({
      user_email: email,
      title: "Password reset requested",
      body: "An administrator asked the authentication provider to send you a password reset link.",
      type: "system",
      read: false,
      is_demo: !!profiles[0].is_demo,
    }).catch(() => null);

    return { ok: true };
  });