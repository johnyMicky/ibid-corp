import { randomUUID } from "node:crypto";
import { adminAuth, adminDb } from "./firebase-admin.server.js";

export async function provisionAccount(data, actorEmail, { firstAdministrator = false } = {}) {
  const email = data.email.trim().toLowerCase();
  const username = data.username.trim().toLowerCase();
  const uid = randomUUID();
  const index = adminDb.collection("usernames").doc(username);
  const bootstrap = adminDb.collection("system").doc("bootstrap");
  const profiles = adminDb.collection("clientProfiles");
  const matchingProfiles = profiles.where("user_email", "==", email);
  const initial = await adminDb.runTransaction(async (tx) => {
    const existing = await tx.get(index);
    const matched = await tx.get(matchingProfiles);
    const installation = firstAdministrator ? await tx.get(bootstrap) : null;
    if (existing.exists) throw new Error("That username is already taken");
    if (installation?.exists) throw new Error("The first administrator was already provisioned");
    if (matched.size > 1 || matched.docs[0]?.data().auth_uid) throw new Error("An account already exists");
    tx.create(index, { reserved: uid });
    if (firstAdministrator) tx.create(bootstrap, { uid });
    return matched.docs[0]?.ref ?? profiles.doc(uid);
  });

  let created = false;
  try {
    await adminAuth.createUser({
      uid, email, displayName: data.full_name, password: data.password,
      disabled: data.status === "suspended",
    });
    created = true;
    const now = new Date().toISOString();
    const grant = adminDb.collection("staffAccess").doc(uid);
    const audit = adminDb.collection("auditLogs").doc();
    const batch = adminDb.batch();
    batch.set(initial, {
      auth_uid: uid, user_email: email, username, full_name: data.full_name, role: data.role,
      status: data.status, archived: false, updated_date: now, created_date: now,
      locale: ({ French: "fr", German: "de" })[data.intake?.language] || "en",
      ...(data.intake && {
        country: data.intake.country,
        phone: data.intake.phone,
        intake_language: data.intake.language,
        intake_service: data.intake.area,
        intake_amount_lost: data.intake.amount_lost,
        intake_best_time: data.intake.best_time,
        intake_message: data.intake.message,
        ...(data.intake.consent && { intake_consent_at: now, intake_consent_recorded_by: actorEmail }),
      }),
    }, { merge: true });
    batch.set(index, { uid, email });
    if (data.role !== "client") batch.create(grant, { user_email: email, auth_uid: uid, role: data.role, created_date: now });
    batch.create(audit, {
      actor_email: actorEmail, action: "user.created", client_email: email, entity_id: initial.id,
      entity_type: "ClientProfile", new_value: `${data.role} / ${data.status}`,
      reason: firstAdministrator ? "Initial installation" : "Account provisioned by administrator",
      client_visible: false, created_date: now,
    });
    await batch.commit();
    return { id: initial.id, email };
  } catch (error) {
    if (created) await adminAuth.deleteUser(uid);
    const cleanup = adminDb.batch();
    cleanup.delete(index);
    if (firstAdministrator) cleanup.delete(bootstrap);
    await cleanup.commit();
    if (error.code === "auth/email-already-exists") throw new Error("An account already exists");
    throw new Error("Unable to create the account");
  }
}
