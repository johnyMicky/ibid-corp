import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { cryptoBalances } from "@/lib/banking";
import { randomUUID } from "node:crypto";
import { adminDb } from "./firebase-admin.server";
import { assertAccountActive, assertAdmin, resolveActor, writeAudit } from "@/lib/dash-authz";

const newReference = () => `NA-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
const PENDING = ["pending", "requested"];

/** Confirmed quantity of an asset: only verified money may leave the account. */
async function confirmedAvailable(service, email, asset) {
  const [records, assetRequests] = await Promise.all([
    service.entities.CryptoRecord.filter({ client_email: email }, { limit: 500 }).then((p) => p.items).catch(() => []),
    service.entities.AccountRequest.filter({ client_email: email, asset }, { limit: 200 }).then((p) => p.items).catch(() => []),
  ]);
  const confirmed = cryptoBalances(records, [], "USD").find((row) => row.code === asset)?.confirmedQuantity || 0;
  const committed = assetRequests
    .filter(
      (row) =>
        row.status !== "declined" &&
        (row.purpose === "split" || row.purpose === "withdraw" || row.purpose === "exchange") &&
        (!row.source_account || row.source_account === "Main account"),
    )
    .reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
  return Math.max(0, confirmed - committed);
}

/** The additional accounts this client has asked for, newest first. */
export const listAccountRequests = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ clientEmail: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const service = context.getServices().data;
    const email = ["admin", "super_admin"].includes(context.user.role) && data.clientEmail ? data.clientEmail : context.user.email;
    const rows = await service.entities.AccountRequest.filter({ client_email: email });
    const items = rows
      .filter((row) => row.client_enabled !== false)
      .sort((a, b) => String(b.created_date || "").localeCompare(String(a.created_date || "")));
    return { items };
  });

const RequestInput = z.object({
  asset: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,12}$/),
  purpose: z.enum(["split", "deposit"]),
  source: z.string().max(120).optional().nullable(),
  amount: z.number().positive().max(1_000_000_000).optional().nullable(),
  label: z.string().max(60).optional().nullable(),
  note: z.string().max(500).optional().nullable(),
});

export const requestAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(RequestInput)
  .handler(async ({ data, context }) => {
    const service = context.getServices().data;
    const caller = context.user;
    await assertAccountActive(service, caller.email);
    if (caller.is_demo) throw new Error("This action is unavailable for demonstration accounts.");

    const profile = await service.entities.ClientProfile
      .filter({ user_email: caller.email }, { limit: 1 })
      .then((page) => page.items[0] || null)
      .catch(() => null);

    const clientName = profile?.full_name || caller.full_name || caller.email;

    const records = await service.entities.CryptoRecord
      .filter({ client_email: caller.email }, { limit: 500 })
      .then((page) => page.items)
      .catch(() => []);
    const held = cryptoBalances(records, [], "USD").find((row) => row.code === data.asset)?.confirmedQuantity || 0;

    const assetRequests = await service.entities.AccountRequest
      .filter({ client_email: caller.email, asset: data.asset }, { limit: 200 })
      .then((page) => page.items)
      .catch(() => []);
    const accounts = assetRequests.filter((row) => !row.is_demo && row.status === "active" && row.client_enabled !== false);

    const splitFromMain = assetRequests
      .filter(
        (row) =>
          row.purpose === "split" &&
          row.status !== "declined" &&
          (!row.source_account || row.source_account === "Main account"),
      )
      .reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
    const availableMain = Math.max(0, held - splitFromMain);

    let splitAmount = 0;
    let sourceLabel = "";
    let accountStatus = "active";
    if (data.purpose === "split") {
      splitAmount = Number(data.amount || 0);
      if (!(splitAmount > 0)) throw new Error("Enter the amount to split.");

      const source = String(data.source || "main").trim();
      if (source === "main" || !source) {
        if (!(availableMain > 0)) throw new Error("You hold no confirmed balance of this crypto to split.");
        if (splitAmount > availableMain + 1e-9) throw new Error("The amount is more than the confirmed balance.");
        sourceLabel = "Main account";
        accountStatus = "suspended";
      } else {
        const account = accounts.find((row) => row.id === source && (row.account_status || "active") === "active");
        if (!account) throw new Error("Choose a wallet you hold in this crypto.");
        if (splitAmount > (Number(account.amount) || 0) + 1e-9) {
          throw new Error("The amount is more than that wallet holds.");
        }
        sourceLabel = account.label || account.reference || "Additional account";
        accountStatus = account.account_status || "active";
      }
    }

    const nextInSeries = (pattern) => {
      const used = assetRequests
        .map((row) => String(row.label || "").match(new RegExp(pattern, "i")))
        .filter(Boolean)
        .map((match) => Number(match[1]));
      return (used.length ? Math.max(...used) : 0) + 1;
    };
    const label =
      (data.label || "").trim() ||
      (data.purpose === "split"
        ? `${data.asset}-Split-${nextInSeries(`^${data.asset}-Split-(\\d+)$`)}`
        : `${data.asset}-${nextInSeries(`^${data.asset}-(\\d+)$`)}`);

    const record = await service.entities.AccountRequest.create({
      client_email: caller.email,
      client_name: clientName,
      label,
      asset: data.asset,
      purpose: data.purpose,
      ...(sourceLabel ? { source_account: sourceLabel } : {}),
      ...(splitAmount > 0 ? { amount: splitAmount } : {}),
      currency: profile?.preferred_currency || "USD",
      note: data.note || "",
      account_status: accountStatus,
      status: "requested",
      reference: newReference(),
    });

    const detail = data.purpose === "split"
      ? `Additional account requested: ${label} (split ${splitAmount} ${data.asset} from ${sourceLabel})`
      : `Additional account requested: ${label} (new ${data.asset} wallet)`;

    await service.entities.AuditLog.create({
      actor_email: caller.email,
      actor_role: caller.role || "user",
      action: "account.requested",
      entity_type: "AccountRequest",
      entity_id: record.id,
      client_email: caller.email,
      detail,
    }).catch(() => null);

    if (profile?.assigned_agent_email) {
      await service.entities.Notification.create({
        user_email: profile.assigned_agent_email,
        title: `New account request · ${label}`,
        body: `${clientName}: ${detail.replace("Additional account requested: ", "")}.`,
        type: "system",
        link: "/admin/balance-requests",
      }).catch(() => null);
    }

    return record;
  });

/**
 * A client withdraws the confirmed balance of an account. The amount is fixed by
 * the desk's confirmed figure, and the request waits for an administrator.
 */
export const requestWithdraw = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      requestId: z.string().optional(),
      asset: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,12}$/).optional(),
      accountLabel: z.string().max(80).optional(),
      amount: z.number().positive().max(1_000_000_000).optional(),
      destinationId: z.string(),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getServices().data;
    const caller = context.user;
    await assertAccountActive(service, caller.email);
    if (caller.is_demo) throw new Error("This action is unavailable for demonstration accounts.");

    let account;
    if (data.requestId) {
      account = await service.entities.AccountRequest.get(data.requestId).catch(() => null);
      if (!account || account.is_demo || account.client_email !== caller.email) throw new Error("Account not found.");
      if (account.purpose === "withdraw") throw new Error("This account is already being withdrawn.");
      if (!(Number(account.amount) > 0)) throw new Error("This account holds no confirmed balance to withdraw.");
    } else {
      if (!data.asset) throw new Error("This account holds no balance to withdraw.");
      const available = await confirmedAvailable(service, caller.email, data.asset);
      if (!(available > 0)) throw new Error("This account holds no confirmed balance to withdraw.");
      account = {
        client_email: caller.email,
        client_name: caller.full_name || caller.email,
        label: data.accountLabel || "Main account",
        asset: data.asset,
        amount: available,
        currency: "USD",
        account_status: "suspended",
      };
    }

    const destination = await service.entities.LinkedAccount.get(data.destinationId).catch(() => null);
    if (!destination || destination.is_demo || destination.client_email !== caller.email || destination.kind !== "wallet") {
      throw new Error("Choose one of your linked crypto accounts.");
    }

    const record = await service.entities.AccountRequest.create({
      client_email: caller.email,
      client_name: account.client_name || caller.full_name || caller.email,
      label: `Withdraw · ${account.label}`,
      asset: account.asset,
      purpose: "withdraw",
      source_account: account.label,
      destination_account: [destination.institution, destination.asset].filter(Boolean).join(" · "),
      amount: Number(account.amount),
      currency: account.currency || "USD",
      account_status: account.account_status || "active",
      status: "pending",
      review_comment: "",
      reference: newReference(),
    });

    const detail = `Withdrawal requested: confirmed balance of ${account.label} (${account.amount} ${account.asset}) to ${record.destination_account}`;

    await service.entities.AuditLog.create({
      actor_email: caller.email,
      actor_role: caller.role || "user",
      action: "account.withdrawal_requested",
      entity_type: "AccountRequest",
      entity_id: record.id,
      client_email: caller.email,
      detail,
    }).catch(() => null);

    return record;
  });

export const requestDeposit = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      asset: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,12}$/),
      accountLabel: z.string().max(80),
      sourceId: z.string(),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getServices().data;
    const caller = context.user;
    await assertAccountActive(service, caller.email);
    if (caller.is_demo) throw new Error("This action is unavailable for demonstration accounts.");

    const source = await service.entities.LinkedAccount.get(data.sourceId).catch(() => null);
    if (!source || source.is_demo || source.client_email !== caller.email || source.kind !== "wallet") {
      throw new Error("Choose one of your linked crypto accounts.");
    }
    if (String(source.asset || "").toUpperCase() !== data.asset) {
      throw new Error("That wallet does not hold this crypto.");
    }

    const amount = Number(source.confirmed_balance ?? 0) || 0;
    if (!(amount > 0)) throw new Error("That wallet holds no balance to deposit.");

    const sourceLabel = [source.institution, source.asset].filter(Boolean).join(" · ");

    const record = await service.entities.AccountRequest.create({
      client_email: caller.email,
      client_name: caller.full_name || caller.email,
      label: `Deposit · ${data.accountLabel}`,
      asset: data.asset,
      purpose: "fund",
      source_account: sourceLabel,
      destination_account: data.accountLabel,
      amount,
      currency: "USD",
      account_status: "active",
      status: "requested",
      reference: newReference(),
    });

    await service.entities.AuditLog.create({
      actor_email: caller.email,
      actor_role: caller.role || "user",
      action: "account.deposit_requested",
      entity_type: "AccountRequest",
      entity_id: record.id,
      client_email: caller.email,
      detail: `Deposit requested: whole balance of ${sourceLabel} (${amount} ${data.asset}) into ${data.accountLabel}`,
    }).catch(() => null);

    return record;
  });

// --------------------------------------------------- correspondence on a linked account

export const requestWithdrawalReview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ accountId: z.string().min(1).max(150) }))
  .handler(async ({ data, context }) => {
    const db = context.getServices().data;
    const caller = context.user;
    await assertAccountActive(db, caller.email);
    if (caller.role !== "client" || caller.is_demo) {
      throw Object.assign(new Error("Client access required"), { status: 403 });
    }

    const accountRef = adminDb.collection("linkedAccounts").doc(data.accountId);
    const requests = adminDb.collection("accountRequests");
    const pending = requests.where("client_email", "==", caller.email)
      .where("source_account_id", "==", data.accountId)
      .where("purpose", "==", "withdraw_review")
      .where("status", "==", "pending").limit(1);

    return adminDb.runTransaction(async (transaction) => {
      const [account, existing] = await Promise.all([transaction.get(accountRef), transaction.get(pending)]);
      const source = account.data();
      if (!source || source.client_email !== caller.email || source.status !== "linked" || source.is_demo) {
        throw Object.assign(new Error("Choose an active linked account"), { status: 404 });
      }
      if (!existing.empty) return { id: existing.docs[0].id };
      const ref = requests.doc();
      const now = new Date().toISOString();
      transaction.create(ref, {
        client_email: caller.email,
        client_name: caller.full_name || caller.email,
        source_account_id: account.id,
        label: source.institution || "Linked account",
        reference: `WR-${randomUUID().slice(0, 8).toUpperCase()}`,
        purpose: "withdraw_review",
        status: "pending",
        created_date: now,
        updated_date: now,
      });
      return { id: ref.id };
    });
  });

export const rejectWithdrawalReview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(150), comment: z.string().trim().min(1).max(1000) }))
  .handler(async ({ data, context }) => {
    const services = context.getServices();
    const actor = await resolveActor(services, context.user);
    assertAdmin(actor);
    const ref = adminDb.collection("accountRequests").doc(data.id);
    const request = await adminDb.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(ref);
      const row = snapshot.data();
      if (!row || row.is_demo || (row.purpose !== "withdraw_review" && row.purpose !== "withdraw")) {
        throw Object.assign(new Error("Withdrawal request not found"), { status: 404 });
      }
      if (row.status === "declined" && row.rejection_comment === data.comment) return null;
      if (!PENDING.includes(row.status)) {
        throw Object.assign(new Error("This request is no longer pending"), { status: 409 });
      }
      const now = new Date().toISOString();
      transaction.update(ref, {
        status: "declined",
        rejection_comment: data.comment,
        review_comment: data.comment,
        reviewed_by: actor.email,
        reviewed_at: now,
        updated_date: now,
      });
      return row;
    });
    if (request) await writeAudit(services.data, actor, {
      action: "account.withdrawal_rejected",
      entity_type: "AccountRequest",
      entity_id: data.id,
      client_email: request.client_email,
      reason: data.comment,
      client_visible: false,
    });
    return { ok: true };
  });

// ---------------------------------------------------------------- admin review

const REVIEW_COLLECTIONS = {
  withdraw: "accountRequests",
  exchange: "exchangeRequests",
};

/** Every withdrawal and exchange waiting for a decision, newest first. */
export const listBalanceRequests = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const services = context.getServices();
    const actor = await resolveActor(services, context.user);
    assertAdmin(actor);

    const db = services.data;
    const collect = async (entity, purpose) => {
      const pending = await entity.filter({ status: "pending" }, { limit: 200 }).then((p) => p.items).catch(() => []);
      const legacy = await entity.filter({ status: "requested" }, { limit: 200 }).then((p) => p.items).catch(() => []);
      return [...pending, ...legacy].map((row) => ({ ...row, kind: purpose }));
    };

    const rows = [
      ...(await collect(db.entities.AccountRequest, "withdraw")).filter((row) => row.purpose === "withdraw"),
      ...(await collect(db.entities.ExchangeRequest, "exchange")),
    ];

    return {
      items: rows.sort((a, b) => String(b.created_date || "").localeCompare(String(a.created_date || ""))),
    };
  });

export const decideBalanceRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      kind: z.enum(["withdraw", "exchange"]),
      id: z.string().min(1).max(150),
      decision: z.enum(["approved", "declined"]),
      comment: z.string().trim().min(1).max(1000),
    }),
  )
  .handler(async ({ data, context }) => {
    const services = context.getServices();
    const actor = await resolveActor(services, context.user);
    assertAdmin(actor);

    const ref = adminDb.collection(REVIEW_COLLECTIONS[data.kind]).doc(data.id);
    const row = await adminDb.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(ref);
      const record = snapshot.data();
      if (!record || record.is_demo) throw Object.assign(new Error("Request not found"), { status: 404 });
      if (!PENDING.includes(record.status)) {
        throw Object.assign(new Error("This request is no longer pending"), { status: 409 });
      }
      const now = new Date().toISOString();
      transaction.update(ref, {
        status: data.decision,
        review_comment: data.comment,
        reviewed_by: actor.email,
        reviewed_at: now,
        updated_date: now,
      });
      return record;
    });

    await writeAudit(services.data, actor, {
      action: `balance.${data.kind}_${data.decision}`,
      entity_type: data.kind === "withdraw" ? "AccountRequest" : "ExchangeRequest",
      entity_id: data.id,
      client_email: row.client_email,
      reason: data.comment,
      client_visible: true,
    });

    return { ok: true, status: data.decision };
  });
