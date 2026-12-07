import { illustrativeScenarios } from "@/lib/illustrative-scenarios";
import { verifyUpload } from "./files.server";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  assertActive,
  canManageCase,
  canSeeCase,
  caseFilterFor,
  matches,
  normalizeEmail,
  paginate,
  pushNotification,
  resolveActor,
  sortNewest,
  visibleCase,
  writeAudit,
} from "@/lib/dash-authz";

// Every function below resolves the caller's role on the server and scopes the
// query itself. The browser never queries these entities directly.

const actorFor = async (context) => {
  const services = context.getServices();
  return { services, db: services.data, actor: await resolveActor(services, context.user) };
};

const scopedCases = (db, actor) => db.entities.Case.filter(caseFilterFor(actor));

const scopedMessages = async (db, cases) =>
  cases.length ? db.entities.Message.filter({ case_id: { $in: cases.map((item) => item.id) } }) : [];

const unreadFor = (messages, email) =>
  messages.filter((message) => message.sender_email !== email && !(message.read_by || []).includes(email));

async function loadCase(db, actor, id) {
  const record = await db.entities.Case.get(id).catch((error) => {
    if (error?.status === 404) return null;
    throw error;
  });
  if (!record || !canSeeCase(actor, record)) return null;
  return record;
}

export const getWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const { db, actor } = await actorFor(context);
    const cases = await scopedCases(db, actor);
    const messages = await scopedMessages(db, cases);
    const notifications = sortNewest(await db.entities.Notification.filter({ user_email: actor.email }));
    return {
      actor: {
        email: actor.email,
        name: actor.name,
        role: actor.role,
        status: actor.status,
        phone: actor.profile?.phone || "",
        country: actor.profile?.country || "",
        isDemo: Boolean(actor.profile?.is_demo),
        locale: actor.profile?.locale || "en",
        isStaff: actor.isStaff,
        isAdmin: actor.isAdmin,
      },
      counts: {
        cases: cases.length,
        unreadMessages: unreadFor(messages, actor.email).length,
        unreadNotifications: notifications.filter((item) => !item.read).length,
      },
      notifications: notifications.slice(0, 6),
    };
  });

export const getClientOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const { db, actor } = await actorFor(context);
    const records = sortNewest(await scopedCases(db, actor));
    const cases = records.map((record) => visibleCase(actor, record));
    const ids = records.map((record) => record.id);

    const [documents, findings, messages] = await Promise.all([
      ids.length ? db.entities.DocumentRecord.filter({ case_id: { $in: ids } }) : [],
      ids.length ? db.entities.ResearchFinding.filter({ case_id: { $in: ids } }) : [],
      scopedMessages(db, records),
    ]);

    const activity = ids.length
      ? sortNewest(await db.entities.AuditLog.filter({ case_id: { $in: ids } }))
          .filter((entry) => entry.client_visible !== false)
          .slice(0, 6)
      : [];

    const primary = cases[0] || null;

    return {
      actor: { email: actor.email, name: actor.name, role: actor.role, status: actor.status },
      cases,
      primary,
      counts: {
        cases: cases.length,
        documents: documents.length,
        findings: findings.filter((item) => item.client_visible !== false).length,
        unreadMessages: unreadFor(messages, actor.email).length,
      },
      activity,
    };
  });

export const listCases = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      q: z.string().optional(),
      status: z.string().optional(),
      page: z.number().optional(),
      pageSize: z.number().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const records = sortNewest(await scopedCases(db, actor));
    const filtered = records.filter((record) => {
      if (data.status && (record.status || "new") !== data.status) return false;
      return matches(data.q, [
        record.reference,
        record.title,
        record.platform,
        record.client_name,
        record.client_email,
        record.country,
        record.agent,
      ]);
    });
    const page = paginate(filtered, data.page || 1, data.pageSize || 8);
    return { ...page, items: page.items.map((record) => visibleCase(actor, record)) };
  });

export const getCase = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const record = await loadCase(db, actor, data.id);
    if (!record) return null;

    const [findings, transactions, documents, messages, activity, crypto] = await Promise.all([
      db.entities.ResearchFinding.filter({ case_id: record.id }),
      db.entities.TransactionRecord.filter({ case_id: record.id }),
      db.entities.DocumentRecord.filter({ case_id: record.id }),
      db.entities.Message.filter({ case_id: record.id }),
      db.entities.AuditLog.filter({ case_id: record.id }),
      db.entities.CryptoRecord.filter({ case_id: record.id }),
    ]);

    return {
      case: visibleCase(actor, record),
      findings: actor.isStaff
        ? sortNewest(findings)
        : sortNewest(findings.filter((item) => item.client_visible !== false)),
      transactions: sortNewest(transactions),
      scenarios: illustrativeScenarios(crypto, record.client_email),
      documents: sortNewest(documents),
      messages: sortNewest(messages).reverse(),
      activity: actor.isStaff
        ? sortNewest(activity)
        : sortNewest(activity).filter((entry) => entry.client_visible !== false),
      permissions: {
        canManage: canManageCase(actor, record),
        canWrite: !(actor.status === "suspended" && !actor.isStaff),
      },
      actor: {
        email: actor.email,
        name: actor.name,
        role: actor.role,
        isStaff: actor.isStaff,
        isAdmin: actor.isAdmin,
      },
    };
  });

export const listTransactions = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ caseId: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const cases = await scopedCases(db, actor);
    const ids = data.caseId ? cases.filter((item) => item.id === data.caseId).map((item) => item.id) : cases.map((item) => item.id);
    if (!ids.length) return [];
    const rows = await db.entities.TransactionRecord.filter({ case_id: { $in: ids } });
    return sortNewest(rows);
  });

export const listDocuments = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ caseId: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const cases = await scopedCases(db, actor);
    const ids = data.caseId ? cases.filter((item) => item.id === data.caseId).map((item) => item.id) : cases.map((item) => item.id);
    if (!ids.length) return [];
    return sortNewest(await db.entities.DocumentRecord.filter({ case_id: { $in: ids } }));
  });

export const addDocument = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      caseId: z.string(),
      name: z.string().min(1),
      category: z.string().min(1),
      file_uri: z.string().min(1),
      size: z.number().optional(),
      mime: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertActive(actor);
    const record = await loadCase(db, actor, data.caseId);
    if (!record) throw Object.assign(new Error("Case not found"), { status: 404 });

    if (data.file_uri) await verifyUpload(context.user.id, data.file_uri);
    const created = await db.entities.DocumentRecord.create({
      case_id: record.id,
      case_reference: record.reference,
      client_email: record.client_email,
      name: data.name,
      category: data.category,
      review_status: "uploaded",
      file_uri: data.file_uri,
      size: data.size || 0,
      mime: data.mime || "",
      uploaded_by_email: actor.email,
      uploaded_by_role: actor.isStaff ? "staff" : "client",
      is_demo: !!record.is_demo,
    });

    await writeAudit(db, actor, {
      action: "document.uploaded",
      entity_type: "DocumentRecord",
      entity_id: created.id,
      detail: `${data.name} uploaded`,
      case_id: record.id,
      client_email: record.client_email,
      is_demo: record.is_demo,
    });

    await pushNotification(
      db,
      actor.isStaff ? record.client_email : record.agent_email,
      {
        title: actor.isStaff ? "New document on your case" : "New document uploaded",
        body: `${record.reference}: ${data.name}`,
        type: "document",
        link: actor.isStaff ? `/portal/cases/${record.id}` : `/admin/cases/${record.id}`,
        is_demo: record.is_demo,
      },
    );

    return created;
  });

export const listConversations = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ q: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const cases = sortNewest(await scopedCases(db, actor));
    const messages = await scopedMessages(db, cases);
    const presences = await db.entities.Presence.filter({});

    const threads = cases
      .map((record) => {
        const thread = sortNewest(messages.filter((message) => message.case_id === record.id));
        if (!thread.length && !data.q) return null;
        const last = thread[0];
        return {
          caseId: record.id,
          reference: record.reference,
          title: record.title || record.platform || record.reference,
          clientName: record.client_name || record.client_email,
          clientEmail: record.client_email,
          agent: record.agent || "",
          status: record.status || "new",
          lastBody: last?.body || "",
          lastAt: last?.created_date || record.updated_date || "",
          unread: unreadFor(thread, actor.email).length,
          clientLastSeen:
            presences.find((item) => normalizeEmail(item.user_email) === normalizeEmail(record.client_email))?.last_seen || "",
          isDemo: !!record.is_demo,
        };
      })
      .filter(Boolean)
      .filter((thread) => matches(data.q, [thread.reference, thread.title, thread.clientName, thread.lastBody]));

    return threads.sort((a, b) => String(b.lastAt).localeCompare(String(a.lastAt)));
  });

export const listMessages = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ caseId: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const record = await loadCase(db, actor, data.caseId);
    if (!record) return [];
    const rows = sortNewest(await db.entities.Message.filter({ case_id: record.id }));
    return rows.reverse();
  });

export const sendMessage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      caseId: z.string(),
      body: z.string().min(1).max(4000),
      attachment_uri: z.string().optional(),
      attachment_name: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertActive(actor);
    const record = await loadCase(db, actor, data.caseId);
    if (!record) throw Object.assign(new Error("Case not found"), { status: 404 });

    if (data.attachment_uri) await verifyUpload(context.user.id, data.attachment_uri);
    const created = await db.entities.Message.create({
      case_id: record.id,
      case_reference: record.reference,
      client_email: record.client_email,
      sender_email: actor.email,
      sender_name: actor.name,
      sender_role: actor.isStaff ? "staff" : "client",
      body: data.body,
      attachment_uri: data.attachment_uri || "",
      attachment_name: data.attachment_name || "",
      read_by: [actor.email],
      is_demo: !!record.is_demo,
    });

    await writeAudit(db, actor, {
      action: "message.sent",
      entity_type: "Message",
      entity_id: created.id,
      detail: actor.isStaff ? "Staff replied" : "Client message received",
      case_id: record.id,
      client_email: record.client_email,
      is_demo: record.is_demo,
    });

    await pushNotification(db, actor.isStaff ? record.client_email : record.agent_email, {
      title: `New message on ${record.reference}`,
      body: data.body.slice(0, 120),
      type: "message",
      link: actor.isStaff ? `/portal/cases/${record.id}` : `/admin/cases/${record.id}`,
      is_demo: record.is_demo,
    });

    return created;
  });

export const markConversationRead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ caseId: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const record = await loadCase(db, actor, data.caseId);
    if (!record) return { updated: 0 };
    return db.entities.Message.updateMany(
      { case_id: record.id, read_by: { $nin: [actor.email] } },
      { $push: { read_by: actor.email } },
    );
  });

export const listNotifications = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const { db, actor } = await actorFor(context);
    return sortNewest(await db.entities.Notification.filter({ user_email: actor.email }));
  });

export const markNotificationRead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const rows = await db.entities.Notification.filter({ id: data.id });
    if (!rows.length || normalizeEmail(rows[0].user_email) !== actor.email) {
      throw Object.assign(new Error("Not found"), { status: 404 });
    }
    return db.entities.Notification.update(data.id, { read: true });
  });

export const markAllNotificationsRead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const { db, actor } = await actorFor(context);
    return db.entities.Notification.updateMany(
      { user_email: actor.email, read: false },
      { $set: { read: true } },
    );
  });

export const listActivity = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ caseId: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const cases = await scopedCases(db, actor);
    const ids = data.caseId
      ? cases.filter((item) => item.id === data.caseId).map((item) => item.id)
      : cases.map((item) => item.id);
    if (!ids.length) return [];
    const rows = sortNewest(await db.entities.AuditLog.filter({ case_id: { $in: ids } }));
    return actor.isStaff ? rows : rows.filter((entry) => entry.client_visible !== false);
  });

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      full_name: z.string().min(1).max(120),
      phone: z.string().max(40).optional(),
      locale: z.enum(["en", "fr", "de"]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { services, db, actor } = await actorFor(context);
    const payload = {
      user_email: actor.email,
      full_name: data.full_name,
      phone: data.phone || "",
      locale: data.locale || "en",
    };
    const saved = actor.profile
      ? await db.entities.ClientProfile.update(actor.profile.id, payload)
      : await db.entities.ClientProfile.create({ ...payload, role: actor.role, status: "active" });

    await services.auth.updateMe({ full_name: data.full_name }).catch(() => null);
    await writeAudit(db, actor, {
      action: "profile.updated",
      entity_type: "ClientProfile",
      entity_id: saved.id,
      detail: "Profile details updated",
    });
    return saved;
  });

// Public website content: only published values, readable without a session.
export const getPublicContent = createServerFn({ method: "GET" })
  .validator(z.object({ preview: z.boolean().optional() }))
  .handler(async ({ data, context }) => {
    // Never fatal: the public site falls back to its own copy.
    try {
      const services = context.getServices();
      const db = services.data;

      // Drafts are only ever returned to an administrator previewing the site.
      let preview = false;
      if (data?.preview) {
        try {
          const actor = await resolveActor(services, await services.auth.me());
          preview = !!actor?.isAdmin;
        } catch {
          preview = false;
        }
      }

      const rows = await db.entities.CmsEntry.filter(preview ? {} : { status: "published" });
      const content = Object.create(null);
      for (const row of rows) {
        if (!["en", "fr", "de"].includes(row.locale) || typeof row.key !== "string") continue;
        const localeValues = content[row.key] ??= {};
        localeValues[row.locale] = preview
          ? row.value ?? row.published_value ?? ""
          : row.published_value ?? "";
      }
      return Object.fromEntries(Object.entries(content));
    } catch {
      return {};
    }
  });