import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  ADMIN_ROLES,
  STAFF_ROLES,
  assertAdmin,
  normalizeEmail,
  resolveActor,
  writeAudit,
} from "@/lib/dash-authz";

import { provisionAccount } from "./provision-account.server";
import { adminAuth, adminDb } from "./firebase-admin.server.js";

const ROLES = ["client", "agent", "admin", "super_admin"];
const ROLE_ORDER = { super_admin: 0, admin: 1, agent: 2, client: 3 };

const actorFor = async (context) => {
  const services = context.getServices();
  return { services, db: services.data, actor: await resolveActor(services, context.user) };
};

const forbidden = (message) => Object.assign(new Error(message), { status: 403 });
const notFound = () => Object.assign(new Error("Not found"), { status: 404 });

/** Only the project owner or a super administrator may hand out administrator roles. */
const assertCanGrant = (actor, role) => {
  if (ADMIN_ROLES.includes(role) && !actor.isSuper && !actor.isOwner) {
    throw forbidden("Only a super administrator can grant administrator roles");
  }
};

const assertNotSelf = (actor, email, message) => {
  if (normalizeEmail(email) === actor.email) throw forbidden(message);
};

/** Staff privileges live in StaffAccess; the profile role is display data only. */
async function syncStaffGrant(db, email, role) {
  const existing = await db.entities.StaffAccess.filter({ user_email: email });
  if (STAFF_ROLES.includes(role)) {
    const profile = await profileFor(db, email);
    if (!profile?.auth_uid) throw new Error("Provision the account before granting staff access");
    if (existing[0]) await db.entities.StaffAccess.update(existing[0].id, { role, auth_uid: profile.auth_uid });
    else await db.entities.StaffAccess.create({ user_email: email, role, auth_uid: profile.auth_uid });
  } else if (existing[0]) {
    await db.entities.StaffAccess.delete(existing[0].id);
  }
}

async function profileFor(db, email) {
  const rows = await db.entities.ClientProfile.filter({ user_email: email });
  return rows[0] || null;
}

/** The role the server will actually enforce for this account. */
async function enforcedRole(db, email) {
  const [grants, users] = await Promise.all([
    db.entities.StaffAccess.filter({ user_email: email }),
    db.entities.User.filter({ email }).catch(() => []),
  ]);
  const granted = grants[0]?.role;
  if (STAFF_ROLES.includes(granted)) return granted;
  return users[0]?.role === "admin" ? "admin" : "client";
}

/** One username per account, compared the way it is stored. */
async function assertUsernameFree(db, username, email) {
  const handle = String(username || "").trim().toLowerCase();
  if (!handle) return;
  const profiles = await db.entities.ClientProfile.list("-created_date", 500);
  const taken = profiles.some(
    (item) =>
      String(item.username || "").trim().toLowerCase() === handle &&
      normalizeEmail(item.user_email) !== email,
  );
  if (taken) throw Object.assign(new Error("That username is already taken"), { status: 400 });
}

/**
 * Every account in the application, with the role the server enforces, the
 * clients an agent carries and the last authenticated heartbeat.
 */
export const listAppUsers = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);

    const [profiles, grants, presence, users] = await Promise.all([
      db.entities.ClientProfile.list("-created_date", 500),
      db.entities.StaffAccess.list("-created_date", 500).catch(() => []),
      db.entities.Presence.list("-last_seen", 500).catch(() => []),
      db.entities.User.list().catch(() => []),
    ]);

    const active = profiles.filter((item) => !item.archived);
    const profileByEmail = new Map(active.map((item) => [normalizeEmail(item.user_email), item]));
    const grantByEmail = new Map(grants.map((item) => [normalizeEmail(item.user_email), item.role]));
    const presenceByEmail = new Map(presence.map((item) => [normalizeEmail(item.user_email), item]));
    const userByEmail = new Map(users.map((item) => [normalizeEmail(item.email), item]));

    // How many client files each agent carries.
    const assigned = new Map();
    for (const item of active) {
      const agent = normalizeEmail(item.assigned_agent_email);
      if (agent) assigned.set(agent, (assigned.get(agent) || 0) + 1);
    }

    const emails = new Set([...userByEmail.keys(), ...profileByEmail.keys()]);
    const rows = [...emails].filter(Boolean).map((email) => {
      const profile = profileByEmail.get(email) || null;
      const platform = userByEmail.get(email) || null;
      const granted = grantByEmail.get(email);
      const role = STAFF_ROLES.includes(granted) ? granted : platform?.role === "admin" ? "admin" : "client";
      const seen = presenceByEmail.get(email) || null;
      return {
        email,
        full_name: profile?.full_name || platform?.full_name || "",
        username: profile?.username || "",
        role,
        status: profile?.status || "active",
        assigned_clients: assigned.get(email) || 0,
        created_date: profile?.created_date || platform?.created_date || null,
        last_login: platform?.last_login || seen?.last_login || seen?.last_seen || null,
        has_account: Boolean(platform),
        is_self: email === actor.email,
      };
    });

    rows.sort(
      (a, b) =>
        (ROLE_ORDER[a.role] - ROLE_ORDER[b.role]) ||
        String(b.created_date || "").localeCompare(String(a.created_date || "")),
    );

    return { rows, viewer: { role: actor.role, isSuper: actor.isSuper, isOwner: actor.isOwner } };
  });

/**
 * Provisions a real authenticated account. The platform owns credentials, so it
 * emails a secure link and the person sets their own password: no password is
 * chosen by the administrator and none is ever stored here.
 */
export const createAppUser = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      full_name: z.string().min(1).max(120),
      username: z.string().min(3).max(40).regex(/^[A-Za-z0-9._-]+$/),
      email: z.string().email(),
      password: z.string().min(12).max(128),
      role: z.enum(ROLES),
      status: z.enum(["active", "suspended"]).default("active"),
    }),
  )
  .handler(async ({ data, context }) => {
    const { actor } = await actorFor(context);
    assertAdmin(actor);
    assertCanGrant(actor, data.role);
    return provisionAccount(data, actor.email);
  });

export const updateAppUser = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      email: z.string().email(),
      full_name: z.string().min(1).max(120),
      username: z.string().min(3).max(40).regex(/^[A-Za-z0-9._-]+$/),
      role: z.enum(ROLES),
      status: z.enum(["active", "suspended"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);

    const email = normalizeEmail(data.email);
    const profile = await profileFor(db, email);
    if (!profile) throw notFound();

    const isSelf = email === actor.email;
    // Your own role and status are not editable from this panel: the submitted
    // values are ignored, so renaming yourself never trips the guard.
    const nextRole = isSelf ? profile.role || "client" : data.role;
    const nextStatus = isSelf ? profile.status || "active" : data.status;

    if (!isSelf) {
      const current = await enforcedRole(db, email);
      // Nobody but a super administrator may grant, change or take away an
      // administrator role, including the one an account already holds.
      if (ADMIN_ROLES.includes(current) && !actor.isSuper && !actor.isOwner) {
        throw forbidden("Only a super administrator can change an administrator");
      }
      assertCanGrant(actor, data.role);
    }

    await assertUsernameFree(db, data.username, email);

    const nextUsername = data.username.trim().toLowerCase();
    const currentUsername = String(profile.username || "").trim().toLowerCase();
    const profileRef = adminDb.collection("clientProfiles").doc(profile.id);
    const handles = adminDb.collection("usernames");
    await adminDb.runTransaction(async (tx) => {
      const next = handles.doc(nextUsername);
      const current = currentUsername ? handles.doc(currentUsername) : null;
      const [nextDoc, priorDoc] = await Promise.all([tx.get(next), current ? tx.get(current) : null]);
      if (nextDoc.exists && nextDoc.data().uid !== profile.auth_uid) throw new Error("That username is already taken");
      if (profile.auth_uid) tx.set(next, { uid: profile.auth_uid, email });
      if (currentUsername !== nextUsername && priorDoc?.data()?.uid === profile.auth_uid && profile.auth_uid) tx.delete(current);
      tx.update(profileRef, { full_name: data.full_name.trim(), username: nextUsername, role: nextRole, status: nextStatus });
    });
    if (profile.auth_uid) await adminAuth.updateUser(profile.auth_uid, { disabled: nextStatus === "suspended" });
    const saved = { id: profile.id };
    await syncStaffGrant(db, email, nextRole);

    await writeAudit(db, actor, {
      action: "user.updated",
      entity_type: "ClientProfile",
      entity_id: profile.id,
      detail: `${email}: role ${profile.role || "client"} → ${nextRole}, status ${profile.status || "active"} → ${nextStatus}`,
      previous_value: `${profile.role || "client"} / ${profile.status || "active"}`,
      new_value: `${nextRole} / ${nextStatus}`,
      client_email: email,
    });
    return { id: saved.id, email };
  });

export const setAppUserStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ email: z.string().email(), status: z.enum(["active", "suspended"]) }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    assertNotSelf(actor, data.email, "You cannot suspend your own account");

    const email = normalizeEmail(data.email);
    const profile = await profileFor(db, email);
    if (!profile) throw notFound();

    const current = await enforcedRole(db, email);
    if (ADMIN_ROLES.includes(current) && !actor.isSuper && !actor.isOwner) {
      throw forbidden("Only a super administrator can suspend an administrator");
    }

    const saved = await db.entities.ClientProfile.update(profile.id, { status: data.status });
    if (profile.auth_uid) await adminAuth.updateUser(profile.auth_uid, { disabled: data.status === "suspended" });
    await writeAudit(db, actor, {
      action: "user.status",
      entity_type: "ClientProfile",
      entity_id: profile.id,
      detail: `${email} set to ${data.status}`,
      previous_value: profile.status || "active",
      new_value: data.status,
      client_email: email,
    });
    return { id: saved.id, status: saved.status };
  });

export const resetAppUserPassword = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ email: z.string().email(), password: z.string().min(12).max(128) }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const email = normalizeEmail(data.email);
    assertCanGrant(actor, await enforcedRole(db, email));
    const account = await adminAuth.getUserByEmail(email);
    await adminAuth.updateUser(account.uid, { password: data.password });
    await adminAuth.revokeRefreshTokens(account.uid);
    await writeAudit(db, actor, {
      action: "user.password_reset", entity_type: "ClientProfile", client_email: email,
      reason: "Password reset by administrator", client_visible: false,
    });
    return { reset: true };
  });

/**
 * Deletes the application account for good: the staff grant, the username handle,
 * the Auth identity and the profile itself go. Nothing is left behind for the
 * client list to keep showing.
 */
export const deleteAppUser = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ email: z.string().email() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    assertNotSelf(actor, data.email, "You cannot delete your own account");

    const email = normalizeEmail(data.email);
    const current = await enforcedRole(db, email);
    if (ADMIN_ROLES.includes(current) && !actor.isSuper && !actor.isOwner) {
      throw forbidden("Only a super administrator can delete an administrator");
    }

    const grants = await db.entities.StaffAccess.filter({ user_email: email });
    await Promise.all(grants.map((grant) => db.entities.StaffAccess.delete(grant.id)));

    const profile = await profileFor(db, email);
    // A self-registered profile carries the uid as its document id, so either one
    // identifies the identity to remove.
    const uid = profile?.auth_uid || profile?.id || null;

    if (profile?.username) {
      await adminDb.collection("usernames").doc(profile.username.toLowerCase()).delete().catch(() => null);
    }
    if (uid) {
      await adminAuth.deleteUser(uid).catch((error) => {
        if (error.code !== "auth/user-not-found") throw error;
      });
    }
    if (profile) await adminDb.collection("clientProfiles").doc(profile.id).delete();

    await writeAudit(db, actor, {
      action: "user.deleted",
      entity_type: "ClientProfile",
      entity_id: profile?.id || "",
      detail: `Account and login removed for ${email}`,
      previous_value: current,
      new_value: "deleted",
      client_email: email,
    });
    return { deleted: true, email };
  });
