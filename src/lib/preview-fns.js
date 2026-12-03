import { illustrativeScenarios } from "@/lib/illustrative-scenarios";
import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { z } from "zod";
import { assertClientAccess, assertStaff, clientResearchRecord, normalizeEmail, resolveActor, sortNewest } from "@/lib/dash-authz";
import { buildClientBalances } from "@/lib/client-balances.server";

// Staff notes never reach a client session, so they are dropped from the preview too.
const withoutStaffNotes = (record) => {
  const { internal_notes, ...rest } = record;
  return rest;
};

/** Read-only portal of the explicitly selected, authorized client. */
export const getClientPreview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ clientId: z.string().min(1).max(100).optional() }))
  .handler(async ({ data, context }) => {
    const services = context.getServices();
    const db = services.data;
    const actor = await resolveActor(services, context.user);
    assertStaff(actor);

    if (!data.clientId) return null;
    const profile = await db.entities.ClientProfile.get(data.clientId).catch((error) => {
      if (error.status === 404) return null;
      throw error;
    });
    if (!profile || (profile.role || "client") !== "client") return null;
    const email = normalizeEmail(profile.user_email);
    await assertClientAccess(db, actor, email);
    const cases = await db.entities.Case.filter({ client_email: email });
    const [documents, crypto, addresses, wallets, messages, notifications, logs, linked, accountRequests, bankRequests] = await Promise.all([
      db.entities.DocumentRecord.filter({ client_email: email }),
      db.entities.CryptoRecord.filter({ client_email: email }),
      db.entities.CryptoAddress.filter({ client_email: email }),
      db.entities.PersonalWalletAddress.filter({ client_email: email }),
      db.entities.Message.filter({ client_email: email }),
      db.entities.Notification.filter({ user_email: email }),
      db.entities.AuditLog.filter({ client_email: email, client_visible: true }),
      db.entities.LinkedAccount.filter({ client_email: email }),
      db.entities.AccountRequest.filter({ client_email: email, client_enabled: { $ne: false } }),
      db.entities.BankAccountRequest.filter({ client_email: email }),
    ]);

    const inbox = sortNewest(notifications);
    const liveWallets = wallets.filter((row) => !row.archived);
    const orderedCases = sortNewest(cases);
    const primaryCase =
      orderedCases.find((row) => !["completed", "closed"].includes(row.status)) || orderedCases[0] || null;

    // The agent card reads the staff profile behind the case agent, so only details
    // the desk actually recorded reach the card.
    const agentEmail = normalizeEmail(primaryCase?.agent_email || profile.assigned_agent_email || "");
    let agent = null;
    if (agentEmail) {
      const rows = await db.entities.ClientProfile.filter({ user_email: agentEmail });
      const staff = rows[0];
      if (staff) {
        agent = {
          name: staff.full_name || primaryCase?.agent || agentEmail,
          role: staff.role,
          phone: staff.phone || "",
          email: staff.user_email || agentEmail,
          personal_email: staff.personal_email || "",
          whatsapp: staff.whatsapp || "",
          fca_registration_number: staff.fca_registration_number || "",
          fca_id: staff.fca_id || "",
          linkedin_url: staff.linkedin_url || "",
          profile_url: staff.profile_url || "",
        };
      }
    }

    return {
      profile,
      agent,
      viewerIsAdmin: actor.isAdmin,
      cases: orderedCases.map(withoutStaffNotes),
      documents: sortNewest(documents),
      crypto: sortNewest(crypto.filter((record) => record.case_id !== "demo-wallet")).map(clientResearchRecord),
      scenarios: illustrativeScenarios(crypto, email),
      balances: await buildClientBalances(crypto, profile.preferred_currency || "USD"),
      accountRequests: sortNewest(accountRequests),
      bankRequests: sortNewest(bankRequests),
      addresses: sortNewest(addresses.filter((row) => !row.is_demo)),
      // The client only ever sees wallets whose ownership has been confirmed.
      wallets: sortNewest(liveWallets.filter((row) => row.ownership_status === "verified")),
      pendingWallets: liveWallets.filter((row) => row.ownership_status !== "verified").length,
      linked: sortNewest(linked.filter((row) => row.status !== "unlinked")),
      messages: sortNewest(messages).slice(0, 8),
      notifications: inbox.slice(0, 6),
      unreadNotifications: inbox.filter((row) => !row.read).length,
      activity: sortNewest(logs).slice(0, 8),
      counts: {
        cases: cases.length,
        documents: documents.length,
        messages: messages.length,
      },
    };
  });

export const listPreviewClients = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const services = context.getServices();
    const db = services.data;
    const actor = await resolveActor(services, context.user);
    assertStaff(actor);
    const scope = actor.isAdmin ? {} : { assigned_agent_email: actor.email };
    const page = await db.entities.ClientProfile.filter({ role: "client", ...scope }, { sort: "full_name", limit: 100 });
    return page.items.map((profile) => ({ id: profile.id, name: profile.full_name || profile.user_email, email: profile.user_email }));
  });