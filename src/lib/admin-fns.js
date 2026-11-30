import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  ADMIN_ROLES,
  STAFF_ROLES,
  assertAdmin,
  assertStaff,
  canManageCase,
  caseFilterFor,
  matches,
  normalizeEmail,
  paginate,
  pushNotification,
  reference,
  resolveActor,
  sortNewest,
  writeAudit,
} from "@/lib/dash-authz";
import { countryName } from "@/lib/countries";

const actorFor = async (context) => {
  const base44 = context.getBase44();
  return { base44, db: base44.asServiceRole, actor: await resolveActor(base44, context.user) };
};

const CASE_STATUSES = [
  "new",
  "assessment",
  "awaiting_documents",
  "document_review",
  "investigation",
  "tracing",
  "report_preparation",
  "completed",
  "closed",
];

const unreadCount = (messages, email) =>
  messages.filter((message) => message.sender_email !== email && !(message.read_by || []).includes(email)).length;

// A stored ISO code is searchable by its name in every language the panel serves.
const countrySearchTerms = (code) =>
  /^[A-Za-z]{2}$/.test(String(code || ""))
    ? ["en", "fr", "de"].map((locale) => countryName(code, locale))
    : [String(code || "")];

export const getAdminStats = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ days: z.number().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertStaff(actor);

    const days = [7, 30, 90, 365].includes(Number(data.days)) ? Number(data.days) : 30;
    const cutoff = Date.now() - days * 86400000;

    const [cases, enquiries, profiles, messages, logs] = await Promise.all([
      db.entities.Case.filter(caseFilterFor(actor)),
      actor.isAdmin ? db.entities.Enquiry.filter({}) : [],
      actor.isAdmin ? db.entities.ClientProfile.filter({}) : [],
      db.entities.Message.filter({}),
      db.entities.AuditLog.filter({}),
    ]);

    const caseIds = new Set(cases.map((item) => item.id));
    const scopedMessages = actor.isAdmin ? messages : messages.filter((item) => caseIds.has(item.case_id));
    const scopedLogs = actor.isAdmin ? logs : logs.filter((item) => caseIds.has(item.case_id));
    const inRange = (value) => new Date(value || 0).getTime() >= cutoff;

    const statusCounts = CASE_STATUSES.map((status) => ({
      status,
      count: cases.filter((item) => (item.status || "new") === status).length,
    }));

    const step = days > 30 ? 7 * 86400000 : 86400000;
    const buckets = Math.min(days > 30 ? Math.ceil(days / 7) : days, 52);
    const series = [];
    for (let index = buckets - 1; index >= 0; index -= 1) {
      const start = Date.now() - index * step;
      const end = start + step;
      series.push({
        date: new Date(start).toISOString().slice(0, 10),
        count: enquiries.filter((item) => {
          const at = new Date(item.created_date || 0).getTime();
          return at >= start && at < end;
        }).length,
      });
    }

    return {
      range: days,
      stats: {
        totalClients: profiles.filter((item) => (item.role || "client") === "client").length,
        newEnquiries: enquiries.filter((item) => (item.status || "new") === "new" && inRange(item.created_date)).length,
        activeCases: cases.filter((item) => !["completed", "closed"].includes(item.status || "new")).length,
        completedReports: cases.filter((item) => item.status === "completed").length,
        awaitingDocuments: cases.filter((item) => item.status === "awaiting_documents").length,
        unreadMessages: unreadCount(scopedMessages, actor.email),
      },
      statusCounts,
      series,
      recent: sortNewest(scopedLogs).slice(0, 8),
      isStaffOnly: !actor.isAdmin,
    };
  });

export const listEnquiries = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ q: z.string().optional(), status: z.string().optional(), page: z.number().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const rows = sortNewest(await db.entities.Enquiry.filter({}));
    const filtered = rows.filter((row) => {
      if (data.status && (row.status || "new") !== data.status) return false;
      return matches(data.q, [
        row.full_name,
        row.email,
        row.reference,
        row.area,
        row.phone,
        ...countrySearchTerms(row.country),
        row.message,
      ]);
    });
    return paginate(filtered, data.page || 1, 10);
  });

export const updateEnquiry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      status: z.enum(["new", "contacted", "assessed", "converted", "closed"]).optional(),
      assigned_to: z.string().optional(),
      internal_note: z.string().optional(),
      country: z.string().max(60).optional(),
      phone: z.string().max(32).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const { id, ...patch } = data;
    const saved = await db.entities.Enquiry.update(id, patch);
    await writeAudit(db, actor, {
      action: "enquiry.updated",
      entity_type: "Enquiry",
      entity_id: id,
      detail: [
        `Enquiry status set to ${patch.status || "unchanged"}`,
        patch.country !== undefined ? `country ${patch.country || "cleared"}` : "",
        patch.phone !== undefined ? "phone updated" : "",
      ]
        .filter(Boolean)
        .join(" · "),
      client_email: saved.email,
      is_demo: saved.is_demo,
    });
    return saved;
  });

export const convertEnquiry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      title: z.string().optional(),
      agent_email: z.string().optional(),
      country: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const rows = await db.entities.Enquiry.filter({ id: data.id });
    const enquiry = rows[0];
    if (!enquiry) throw Object.assign(new Error("Enquiry not found"), { status: 404 });

    const staff = await db.entities.ClientProfile.filter({ user_email: data.agent_email || "" });
    const agentName = staff[0]?.full_name || data.agent_email || "";

    const created = await db.entities.Case.create({
      reference: reference("RC"),
      title: data.title || enquiry.area || `Claim enquiry ${enquiry.reference || ""}`.trim(),
      description: enquiry.message,
      country: countryName(data.country || enquiry.country, "en") || "",
      platform: enquiry.area || "Claim",
      value: enquiry.amount_lost || "",
      status: "new",
      progress: 5,
      latest_update: "Case opened from an enquiry.",
      client_email: normalizeEmail(enquiry.email),
      client_name: enquiry.full_name,
      agent: agentName,
      agent_email: data.agent_email || "",
      opened_date: new Date().toISOString().slice(0, 10),
      accounts: [],
      accounts_verified: 0,
      is_demo: !!enquiry.is_demo,
    });

    await db.entities.Enquiry.update(enquiry.id, { status: "converted", converted_case_id: created.id });

    const existing = await db.entities.ClientProfile.filter({ user_email: normalizeEmail(enquiry.email) });
    if (!existing.length) {
      await db.entities.ClientProfile.create({
        user_email: normalizeEmail(enquiry.email),
        full_name: enquiry.full_name,
        role: "client",
        status: "active",
        locale: enquiry.language === "fr" || enquiry.language === "de" ? enquiry.language : "en",
        is_demo: !!enquiry.is_demo,
      }).catch(() => null);
    }

    await writeAudit(db, actor, {
      action: "case.created",
      entity_type: "Case",
      entity_id: created.id,
      detail: `Case ${created.reference} opened from enquiry ${enquiry.reference || enquiry.id}`,
      case_id: created.id,
      client_email: created.client_email,
      is_demo: created.is_demo,
    });

    await pushNotification(db, created.client_email, {
      title: "Your case has been opened",
      body: `${created.reference} is now with our team.`,
      type: "case_update",
      link: `/portal/cases/${created.id}`,
      is_demo: created.is_demo,
    });

    return created;
  });

export const listClients = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      q: z.string().optional(),
      status: z.string().optional(),
      page: z.number().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const [profiles, cases] = await Promise.all([
      db.entities.ClientProfile.filter({}),
      db.entities.Case.filter({}),
    ]);
    const clients = profiles.filter((profile) => (profile.role || "client") === "client");
    const filtered = clients.filter((profile) => {
      if (data.status && (profile.status || "active") !== data.status) return false;
      return matches(data.q, [
        profile.full_name,
        profile.user_email,
        profile.phone,
        ...countrySearchTerms(profile.country),
      ]);
    });
    const sorted = sortNewest(filtered);
    const page = paginate(sorted, data.page || 1, 10);
    return {
      ...page,
      items: page.items.map((profile) => ({
        ...profile,
        caseCount: cases.filter((item) => normalizeEmail(item.client_email) === normalizeEmail(profile.user_email)).length,
      })),
    };
  });

export const getClient = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const profile = await db.entities.ClientProfile.get(data.id).catch(() => null);
    if (!profile) return null;
    const email = normalizeEmail(profile.user_email);
    const [cases, logs, documents, staff, presence, crypto, addresses, linked] = await Promise.all([
      db.entities.Case.filter({ client_email: email }),
      db.entities.AuditLog.filter({ client_email: email }),
      db.entities.DocumentRecord.filter({ client_email: email }),
      db.entities.ClientProfile.filter({}),
      db.entities.Presence.filter({ user_email: email }),
      db.entities.CryptoRecord.filter({ client_email: email }),
      db.entities.CryptoAddress.filter({ client_email: email }),
      db.entities.LinkedAccount.filter({ client_email: email }),
    ]);
    return {
      profile,
      cases: sortNewest(cases),
      activity: sortNewest(logs).slice(0, 30),
      documents: sortNewest(documents),
      crypto: sortNewest(crypto),
      addresses: sortNewest(addresses),
      linked: sortNewest(linked.filter((row) => row.status !== "unlinked")),
      presence: presence[0] || null,
      documentCount: documents.length,
      staff: staff
        .filter((item) => STAFF_ROLES.includes(item.role || ""))
        .map((item) => ({ email: item.user_email, name: item.full_name || item.user_email, role: item.role })),
    };
  });

export const updateClient = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      full_name: z.string().optional(),
      phone: z.string().optional(),
      country: z.string().optional(),
      locale: z.enum(["en", "fr", "de"]).optional(),
      auth_provider: z.enum(["unknown", "email", "google", "microsoft", "apple", "sso"]).optional(),
      status: z.enum(["active", "suspended"]).optional(),
      role: z.enum(["client", "agent", "admin", "super_admin"]).optional(),
      assigned_agent_email: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const { id, ...patch } = data;
    if (patch.role && ADMIN_ROLES.includes(patch.role) && !actor.isSuper) {
      throw Object.assign(new Error("Only a super administrator can grant administrator roles"), { status: 403 });
    }
    const before = await db.entities.ClientProfile.get(id).catch(() => null);
    const saved = await db.entities.ClientProfile.update(id, patch);
    const changes = Object.keys(patch)
      .filter((field) => String(before?.[field] ?? "") !== String(patch[field] ?? ""))
      .map((field) => `${field}: "${before?.[field] ?? ""}" → "${patch[field] ?? ""}"`);
    await writeAudit(db, actor, {
      action: patch.status ? "client.status" : "client.updated",
      entity_type: "ClientProfile",
      entity_id: id,
      detail: patch.status ? `Account ${patch.status}` : `Client details updated${changes.length ? ` (${changes.join("; ")})` : ""}`,
      client_email: saved.user_email,
      is_demo: saved.is_demo,
    });
    if (patch.status) {
      await pushNotification(db, saved.user_email, {
        title: patch.status === "suspended" ? "Account suspended" : "Account activated",
        body:
          patch.status === "suspended"
            ? "Your portal access has been suspended. Contact the administration."
            : "Your portal access has been restored.",
        type: "system",
        is_demo: saved.is_demo,
      });
    }
    return saved;
  });

export const inviteUser = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      email: z.string().email(),
      full_name: z.string().optional(),
      role: z.enum(["client", "agent", "admin", "super_admin"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const { base44, db, actor } = await actorFor(context);
    assertAdmin(actor);
    if (ADMIN_ROLES.includes(data.role) && !actor.isSuper) {
      throw Object.assign(new Error("Only a super administrator can grant administrator roles"), { status: 403 });
    }
    const email = normalizeEmail(data.email);
    // The platform sends the secure invitation link; the platform role stays "user".
    await base44.users.inviteUser(email, "user");

    const existing = await db.entities.ClientProfile.filter({ user_email: email });
    const saved = existing.length
      ? await db.entities.ClientProfile.update(existing[0].id, {
          role: data.role,
          full_name: data.full_name || existing[0].full_name || "",
        })
      : await db.entities.ClientProfile.create({
          user_email: email,
          full_name: data.full_name || "",
          role: data.role,
          status: "active",
          locale: "en",
        });

    await writeAudit(db, actor, {
      action: "user.invited",
      entity_type: "ClientProfile",
      entity_id: saved.id,
      detail: `${email} invited as ${data.role}`,
      client_email: email,
    });
    return saved;
  });

export const listStaff = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const profiles = await db.entities.ClientProfile.filter({});
    const staff = profiles.filter((item) => STAFF_ROLES.includes(item.role || ""));
    if (!staff.some((item) => normalizeEmail(item.user_email) === actor.email)) {
      staff.push({
        id: "self",
        user_email: actor.email,
        full_name: actor.name,
        role: actor.role,
        status: "active",
      });
    }
    return staff.sort((a, b) => String(a.role).localeCompare(String(b.role)));
  });

export const updateStaffRole = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), role: z.enum(["client", "agent", "admin", "super_admin"]) }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const target = await db.entities.ClientProfile.get(data.id).catch(() => null);
    if (!target) throw Object.assign(new Error("Not found"), { status: 404 });
    if (normalizeEmail(target.user_email) === actor.email) {
      throw Object.assign(new Error("You cannot change your own role"), { status: 403 });
    }
    if (ADMIN_ROLES.includes(data.role) && !actor.isSuper) {
      throw Object.assign(new Error("Only a super administrator can grant administrator roles"), { status: 403 });
    }
    const saved = await db.entities.ClientProfile.update(data.id, { role: data.role });
    await writeAudit(db, actor, {
      action: "staff.role",
      entity_type: "ClientProfile",
      entity_id: data.id,
      detail: `${target.user_email} set to ${data.role}`,
      client_email: target.user_email,
    });
    return saved;
  });

export const saveStaffProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      full_name: z.string().max(120).optional(),
      phone: z.string().max(40).optional(),
      personal_email: z.string().max(160).optional(),
      whatsapp: z.string().max(40).optional(),
      fca_registration_number: z.string().max(40).optional(),
      fca_id: z.string().max(40).optional(),
      linkedin_url: z.string().max(300).optional(),
      profile_url: z.string().max(300).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const { id, ...patch } = data;
    const target = await db.entities.ClientProfile.get(id).catch(() => null);
    if (!target) throw Object.assign(new Error("Not found"), { status: 404 });
    const clean = Object.fromEntries(
      Object.entries(patch).map(([key, value]) => [key, String(value ?? "").trim()]),
    );
    const saved = await db.entities.ClientProfile.update(id, clean);
    await writeAudit(db, actor, {
      action: "staff.profile",
      entity_type: "ClientProfile",
      entity_id: id,
      detail: `Contact details updated for ${target.user_email}`,
      client_email: target.user_email,
    });
    return saved;
  });

export const listClientOptions = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const profiles = await db.entities.ClientProfile.filter({});
    return {
      clients: profiles
        .filter((item) => (item.role || "client") === "client")
        .map((item) => ({ id: item.id, email: item.user_email, name: item.full_name || item.user_email })),
      staff: profiles
        .filter((item) => STAFF_ROLES.includes(item.role || ""))
        .map((item) => ({ email: item.user_email, name: item.full_name || item.user_email, role: item.role })),
    };
  });

export const createCase = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      client_email: z.string().email(),
      client_name: z.string().optional(),
      title: z.string().min(2),
      description: z.string().optional(),
      country: z.string().optional(),
      platform: z.string().optional(),
      agent_email: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertStaff(actor);
    const agentEmail = actor.role === "agent" ? actor.email : normalizeEmail(data.agent_email || "");
    const staff = agentEmail ? await db.entities.ClientProfile.filter({ user_email: agentEmail }) : [];

    const created = await db.entities.Case.create({
      reference: reference("RC"),
      title: data.title,
      description: data.description || "",
      country: data.country || "",
      platform: data.platform || "Claim",
      value: "",
      status: "new",
      progress: 5,
      latest_update: "Case opened.",
      client_email: normalizeEmail(data.client_email),
      client_name: data.client_name || "",
      agent: staff[0]?.full_name || agentEmail,
      agent_email: agentEmail,
      opened_date: new Date().toISOString().slice(0, 10),
      accounts: [],
      accounts_verified: 0,
      is_demo: false,
    });

    await writeAudit(db, actor, {
      action: "case.created",
      entity_type: "Case",
      entity_id: created.id,
      detail: `Case ${created.reference} created`,
      case_id: created.id,
      client_email: created.client_email,
    });
    await pushNotification(db, created.client_email, {
      title: "A case has been opened for you",
      body: `${created.reference}: ${created.title}`,
      type: "case_update",
      link: `/portal/cases/${created.id}`,
    });
    return created;
  });

export const updateCase = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      title: z.string().optional(),
      description: z.string().optional(),
      country: z.string().optional(),
      status: z.enum(CASE_STATUSES).optional(),
      risk_level: z.enum(["high", "medium", "low", "no_risk"]).optional(),
      progress: z.number().min(0).max(100).optional(),
      agent_email: z.string().optional(),
      latest_update: z.string().optional(),
      findings_summary: z.string().optional(),
      client_notes: z.string().optional(),
      internal_notes: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const record = await db.entities.Case.get(data.id).catch(() => null);
    if (!record) throw Object.assign(new Error("Not found"), { status: 404 });
    if (!canManageCase(actor, record)) throw Object.assign(new Error("Forbidden"), { status: 403 });

    const { id, ...patch } = data;
    if (patch.agent_email !== undefined && actor.role === "agent") delete patch.agent_email;
    if (patch.agent_email !== undefined) {
      const staff = patch.agent_email ? await db.entities.ClientProfile.filter({ user_email: patch.agent_email }) : [];
      patch.agent = staff[0]?.full_name || patch.agent_email;
    }

    const changed = Object.keys(patch).filter((key) => String(record[key] ?? "") !== String(patch[key] ?? ""));
    const saved = await db.entities.Case.update(id, patch);

    await writeAudit(db, actor, {
      action: patch.status ? "case.status" : "case.updated",
      entity_type: "Case",
      entity_id: id,
      detail: patch.status
        ? `Status set to ${patch.status}`
        : `Updated: ${changed.join(", ") || "no changes"}`,
      case_id: id,
      client_email: record.client_email,
      client_visible: patch.internal_notes === undefined || changed.some((key) => key !== "internal_notes"),
      is_demo: record.is_demo,
    });

    if (patch.status || patch.latest_update || patch.client_notes) {
      await pushNotification(db, record.client_email, {
        title: `Update on ${record.reference}`,
        body: patch.latest_update || `Status: ${patch.status || record.status}`,
        type: "case_update",
        link: `/portal/cases/${id}`,
        is_demo: record.is_demo,
      });
    }
    return saved;
  });

export const listAuditLogs = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ q: z.string().optional(), page: z.number().optional(), days: z.number().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const days = Number(data.days) || 0;
    const cutoff = days ? Date.now() - days * 86400000 : 0;
    const rows = sortNewest(await db.entities.AuditLog.filter({})).filter((entry) => {
      if (cutoff && new Date(entry.created_date || 0).getTime() < cutoff) return false;
      return matches(data.q, [entry.actor_email, entry.action, entry.detail, entry.entity_type, entry.client_email]);
    });
    return paginate(rows, data.page || 1, 15);
  });

export const listCmsEntries = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    return sortNewest(await db.entities.CmsEntry.filter({}));
  });

export const saveCmsEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().optional(),
      key: z.string().min(1),
      section: z.string().min(1),
      locale: z.enum(["en", "fr", "de"]),
      label: z.string().optional(),
      value: z.string(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const current = data.id ? await db.entities.CmsEntry.get(data.id).catch(() => null) : null;
    const valueChanged = !current || (current.value || "") !== data.value;
    const payload = {
      key: data.key,
      section: data.section,
      locale: data.locale,
      label: data.label || data.key,
      value: data.value,
      updated_by: actor.email,
      // A changed factual figure has to be verified again before it can go live.
      verification_status: valueChanged ? "unverified" : current?.verification_status || "unverified",
      verified_by: valueChanged ? "" : current?.verified_by || "",
      verified_at: valueChanged ? "" : current?.verified_at || "",
    };

    let saved;
    if (data.id) {
      const history = [{ value: current?.value || "", at: new Date().toISOString(), by: actor.email }, ...(current?.history || [])].slice(0, 10);
      saved = await db.entities.CmsEntry.update(data.id, { ...payload, history });
    } else {
      const existing = await db.entities.CmsEntry.filter({ key: data.key, locale: data.locale });
      saved = existing.length
        ? await db.entities.CmsEntry.update(existing[0].id, {
            ...payload,
            history: [{ value: existing[0].value || "", at: new Date().toISOString(), by: actor.email }, ...(existing[0].history || [])].slice(0, 10),
          })
        : await db.entities.CmsEntry.create({ ...payload, status: "draft", history: [] });
    }

    await writeAudit(db, actor, {
      action: "cms.saved",
      entity_type: "CmsEntry",
      entity_id: saved.id,
      detail: `${data.key} (${data.locale}) saved as draft`,
    });
    return saved;
  });

export const publishCmsEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const current = await db.entities.CmsEntry.get(data.id).catch(() => null);
    if (!current) throw Object.assign(new Error("Not found"), { status: 404 });

    // Factual performance figures, financial outcomes and third-party
    // affiliations must be verified before they can be published.
    if (isFactualEntry(current) && current.verification_status !== "verified") {
      throw Object.assign(new Error("Verify this figure before publishing it"), { status: 400 });
    }

    const saved = await db.entities.CmsEntry.update(data.id, {
      published_value: current.value || "",
      status: "published",
      updated_by: actor.email,
    });
    await writeAudit(db, actor, {
      action: "cms.published",
      entity_type: "CmsEntry",
      entity_id: data.id,
      detail: `${current.key} (${current.locale}) published`,
    });
    return saved;
  });

const FACTUAL_PREFIXES = ["stat.", "trust.", "affiliation."];
const isFactualEntry = (entry) =>
  FACTUAL_PREFIXES.some((prefix) => String(entry?.key || "").startsWith(prefix)) || entry?.section === "trust";

export const unpublishCmsEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const current = await db.entities.CmsEntry.get(data.id).catch(() => null);
    if (!current) throw Object.assign(new Error("Not found"), { status: 404 });
    const saved = await db.entities.CmsEntry.update(data.id, {
      published_value: "",
      status: "draft",
      updated_by: actor.email,
    });
    await writeAudit(db, actor, {
      action: "cms.unpublished",
      entity_type: "CmsEntry",
      entity_id: data.id,
      detail: `${current.key} (${current.locale}) withdrawn from the website`,
    });
    return saved;
  });

export const verifyCmsEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), verified: z.boolean() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const current = await db.entities.CmsEntry.get(data.id).catch(() => null);
    if (!current) throw Object.assign(new Error("Not found"), { status: 404 });
    const saved = await db.entities.CmsEntry.update(data.id, {
      verification_status: data.verified ? "verified" : "unverified",
      verified_by: data.verified ? actor.email : "",
      verified_at: data.verified ? new Date().toISOString() : "",
    });
    await writeAudit(db, actor, {
      action: data.verified ? "cms.verified" : "cms.unverified",
      entity_type: "CmsEntry",
      entity_id: data.id,
      detail: `${current.key} (${current.locale}) ${data.verified ? "verified" : "verification withdrawn"}`,
    });
    return saved;
  });

export const restoreCmsRevision = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), index: z.number().int().min(0) }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const current = await db.entities.CmsEntry.get(data.id).catch(() => null);
    if (!current) throw Object.assign(new Error("Not found"), { status: 404 });
    const revision = (current.history || [])[data.index];
    if (!revision) throw Object.assign(new Error("Revision not found"), { status: 404 });

    const history = [
      { value: current.value || "", at: new Date().toISOString(), by: actor.email },
      ...(current.history || []).filter((_, index) => index !== data.index),
    ].slice(0, 10);

    const saved = await db.entities.CmsEntry.update(data.id, {
      value: revision.value || "",
      verification_status: "unverified",
      verified_by: "",
      verified_at: "",
      history,
      updated_by: actor.email,
    });

    await writeAudit(db, actor, {
      action: "cms.revision_restored",
      entity_type: "CmsEntry",
      entity_id: data.id,
      detail: `${current.key} (${current.locale}) restored to the revision of ${revision.at || "unknown date"}`,
    });
    return saved;
  });

// Operational settings are saved and published in one step.
export const saveSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      entries: z.array(
        z.object({
          key: z.string().min(1),
          section: z.string().min(1),
          locale: z.enum(["en", "fr", "de"]).optional(),
          label: z.string().optional(),
          value: z.string(),
        }),
      ).max(60),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const saved = [];
    for (const entry of data.entries) {
      const locale = entry.locale || "en";
      const existing = await db.entities.CmsEntry.filter({ key: entry.key, locale });
      const payload = {
        key: entry.key,
        section: entry.section,
        locale,
        label: entry.label || entry.key,
        value: entry.value,
        published_value: entry.value,
        status: "published",
        updated_by: actor.email,
      };
      saved.push(
        existing.length
          ? await db.entities.CmsEntry.update(existing[0].id, payload)
          : await db.entities.CmsEntry.create(payload),
      );
    }
    await writeAudit(db, actor, {
      action: "settings.saved",
      entity_type: "CmsEntry",
      detail: `${saved.length} settings saved`,
    });
    return saved;
  });

export const listBranches = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    return sortNewest(await db.entities.Branch.filter({}));
  });

export const saveBranch = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().optional(),
      name: z.string().min(1),
      city: z.string().min(1),
      country: z.string().optional(),
      address: z.string().optional(),
      phone: z.string().optional(),
      email: z.string().optional(),
      status: z.enum(["active", "planned"]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const { id, ...payload } = data;
    const saved = id
      ? await db.entities.Branch.update(id, payload)
      : await db.entities.Branch.create({ ...payload, order: Date.now() });
    await writeAudit(db, actor, {
      action: id ? "branch.updated" : "branch.created",
      entity_type: "Branch",
      entity_id: saved.id,
      detail: `${saved.name} saved`,
    });
    return saved;
  });

export const deleteBranch = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    await db.entities.Branch.delete(data.id);
    await writeAudit(db, actor, { action: "branch.deleted", entity_type: "Branch", entity_id: data.id, detail: "Branch deleted" });
    return { ok: true };
  });

export const listTeam = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    return sortNewest(await db.entities.TeamMember.filter({}));
  });

export const saveTeamMember = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().optional(),
      name: z.string().min(1),
      title: z.string().min(1),
      bio: z.string().optional(),
      email: z.string().optional(),
      photo_url: z.string().optional(),
      status: z.enum(["active", "hidden"]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const { id, ...payload } = data;
    const saved = id
      ? await db.entities.TeamMember.update(id, payload)
      : await db.entities.TeamMember.create({ ...payload, order: Date.now() });
    await writeAudit(db, actor, {
      action: id ? "team.updated" : "team.created",
      entity_type: "TeamMember",
      entity_id: saved.id,
      detail: `${saved.name} saved`,
    });
    return saved;
  });

export const deleteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    await db.entities.TeamMember.delete(data.id);
    await writeAudit(db, actor, { action: "team.deleted", entity_type: "TeamMember", entity_id: data.id, detail: "Team member deleted" });
    return { ok: true };
  });

export const sendClientNotification = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ email: z.string().email(), title: z.string().min(1), body: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    await pushNotification(db, data.email, {
      title: data.title,
      body: data.body || "",
      type: "system",
    });
    await writeAudit(db, actor, {
      action: "notification.sent",
      entity_type: "Notification",
      detail: `Notification sent to ${data.email}`,
      client_email: normalizeEmail(data.email),
    });
    return { ok: true };
  });