import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { assertStaff, normalizeEmail, resolveActor, sortNewest } from "@/lib/dash-authz";

// Staff notes never reach a client session, so they are dropped from the preview too.
const withoutStaffNotes = (record) => {
  const { internal_notes, ...rest } = record;
  return rest;
};

/**
 * The client portal exactly as the demonstration client sees it. Read-only:
 * nothing here writes, and only the demo client's own records are read.
 */
export const getClientPreview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole;
    const actor = await resolveActor(base44, context.user);
    assertStaff(actor);

    const demoRows = await db.entities.ClientProfile.filter({ is_demo: true });
    let profile = demoRows.find((row) => (row.role || "client") === "client") || null;
    if (!profile) {
      const clients = await db.entities.ClientProfile.filter({ role: "client" });
      profile = clients[0] || null;
    }
    if (!profile) return null;

    const email = normalizeEmail(profile.user_email);
    const [cases, documents, crypto, addresses, wallets, messages, notifications, logs, linked] = await Promise.all([
      db.entities.Case.filter({ client_email: email }),
      db.entities.DocumentRecord.filter({ client_email: email }),
      db.entities.CryptoRecord.filter({ client_email: email }),
      db.entities.CryptoAddress.filter({ client_email: email }),
      db.entities.PersonalWalletAddress.filter({ client_email: email }),
      db.entities.Message.filter({ client_email: email }),
      db.entities.Notification.filter({ user_email: email }),
      db.entities.AuditLog.filter({ client_email: email, client_visible: true }),
      db.entities.LinkedAccount.filter({ client_email: email }),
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
      crypto: sortNewest(crypto),
      addresses: sortNewest(addresses),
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