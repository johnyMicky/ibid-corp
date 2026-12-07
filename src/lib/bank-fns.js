import { verifyUpload } from "./files.server";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertAccountActive } from "@/lib/dash-authz";

const newReference = () => `BR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** The bank account applications on file: the client's own, or all of them for the desk. */
export const listBankRequests = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ clientEmail: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const service = context.getServices().data;
    const admin = ["admin", "super_admin"].includes(context.user.role);
    const query = admin
      ? data.clientEmail
        ? { client_email: data.clientEmail }
        : {}
      : { client_email: context.user.email };

    const page = await service.entities.BankAccountRequest.filter(query, { limit: 200 });
    const items = page.items.sort((a, b) =>
      String(b.created_date || "").localeCompare(String(a.created_date || "")),
    );
    return { items };
  });

/** A client applies for a crypto-friendly bank account. */
export const requestBankAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      fullName: z.string().trim().min(2).max(120),
      email: z.string().trim().regex(EMAIL).max(160),
      phone: z.string().trim().min(4).max(40),
      country: z.string().trim().length(2),
      citizenship: z.string().trim().length(2),
      occupation: z.string().trim().min(2).max(120),
      balanceRange: z.enum(["under_50k", "50k_250k", "250k_1m", "1m_5m", "over_5m"]),
      sourceOfFunds: z.string().trim().min(5).max(1000),
      documentType: z.enum(["passport", "national_id", "driving_licence", "proof_of_address"]),
      documentUri: z.string().min(1).max(600),
      documentName: z.string().max(200).optional(),
      fundsUri: z.string().min(1).max(600),
      fundsName: z.string().max(200).optional(),
      notes: z.string().max(500).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getServices().data;
    const caller = context.user;
    if (caller.is_demo) throw new Error("Bank applications are unavailable in demonstration mode");
    await assertAccountActive(service, caller.email);

    const profile = await service.entities.ClientProfile
      .filter({ user_email: caller.email }, { limit: 1 })
      .then((page) => page.items[0] || null)
      .catch(() => null);

    await Promise.all([verifyUpload(context.user.id, data.documentUri), verifyUpload(context.user.id, data.fundsUri)]);
    const record = await service.entities.BankAccountRequest.create({
      client_email: caller.email,
      client_name: profile?.full_name || caller.full_name || caller.email,
      full_name: data.fullName,
      email: data.email,
      phone: data.phone,
      country: data.country.toUpperCase(),
      citizenship: data.citizenship.toUpperCase(),
      occupation: data.occupation,
      balance_range: data.balanceRange,
      source_of_funds: data.sourceOfFunds,
      document_type: data.documentType,
      document_uri: data.documentUri,
      document_name: data.documentName || "",
      funds_uri: data.fundsUri,
      funds_name: data.fundsName || "",
      notes: data.notes || "",
      status: "searching",
      currency: profile?.preferred_currency || "USD",
      reference: newReference(),
    });

    await service.entities.AuditLog.create({
      actor_email: caller.email,
      actor_role: caller.role || "user",
      action: "bank.requested",
      entity_type: "BankAccountRequest",
      entity_id: record.id,
      client_email: caller.email,
      detail: `Crypto-friendly bank account requested (${data.country.toUpperCase()})`,
    }).catch(() => null);

    if (profile?.assigned_agent_email) {
      await service.entities.Notification.create({
        user_email: profile.assigned_agent_email,
        title: "New bank account request",
        body: `${record.client_name} applied for a crypto-friendly account in ${data.country.toUpperCase()}.`,
        type: "system",
        link: "/admin/bank-requests",
      }).catch(() => null);
    }

    return record;
  });

/** The desk records the bank it found, or declines the application. */
export const reviewBankRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      status: z.enum(["searching", "approved", "declined"]),
      bankName: z.string().max(120).optional(),
      accountHolder: z.string().max(120).optional(),
      accountNumber: z.string().max(40).optional(),
      sortCode: z.string().max(20).optional(),
      iban: z.string().max(40).optional(),
      bicSwift: z.string().max(20).optional(),
      currency: z.enum(["USD", "EUR", "GBP"]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    if (!["admin", "super_admin"].includes(context.user.role)) {
      throw Object.assign(new Error("Forbidden"), { status: 403 });
    }

    const service = context.getServices().data;
    const { id, ...patch } = data;

    const existing = await service.entities.BankAccountRequest.get(id);
    if (!existing || existing.is_demo) throw Object.assign(new Error("Bank application not found"), { status: 404 });
    const record = await service.entities.BankAccountRequest.update(id, {
      status: patch.status,
      bank_name: patch.bankName || "",
      account_holder: patch.accountHolder || "",
      account_number: patch.accountNumber || "",
      sort_code: patch.sortCode || "",
      iban: patch.iban || "",
      bic_swift: patch.bicSwift || "",
      ...(patch.currency ? { currency: patch.currency } : {}),
      reviewed_by: context.user.email,
      reviewed_at: new Date().toISOString(),
    });

    await service.entities.AuditLog.create({
      actor_email: context.user.email,
      actor_role: context.user.role,
      action: "bank.reviewed",
      entity_type: "BankAccountRequest",
      entity_id: id,
      client_email: record.client_email,
      detail: `Bank request ${record.reference || id} marked ${patch.status}${patch.bankName ? ` · ${patch.bankName}` : ""}`,
    }).catch(() => null);

    await service.entities.Notification.create({
      user_email: record.client_email,
      title: patch.status === "approved" ? "Your bank account is open" : "Bank account request updated",
      body:
        patch.status === "approved"
          ? `${patch.bankName || "Your bank"} account details are now on your accounts page.`
          : patch.status === "declined"
            ? "Your bank account request was declined. Contact your desk for the reason."
            : "Your bank account request is being reviewed.",
      type: "system",
      link: "/portal/accounts",
    }).catch(() => null);

    return record;
  });