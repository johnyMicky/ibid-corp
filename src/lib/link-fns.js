import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertActive, assertClientAccess, normalizeEmail, pushNotification, resolveActor, sortNewest, writeAudit } from "@/lib/dash-authz";
import { NETWORKS, validateAddress } from "@/lib/crypto-assets";

// Linking an exchange, bank or wallet, and the documents a client can request
// from the records already on their file.

const actorFor = async (context) => {
  const services = context.getServices();
  return { db: services.data, actor: await resolveActor(services, context.user) };
};

const today = () => new Date().toISOString().slice(0, 10);
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const makeRef = (prefix) =>
  `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}${Date.now().toString(36).slice(-2).toUpperCase()}`;

const subjectEmail = async (db, actor, requested) => {
  const email = actor.isStaff ? normalizeEmail(requested || "") : normalizeEmail(actor.email);
  if (!email) throw fail("A client email is required");
  await assertClientAccess(db, actor, email);
  return email;
};

const formatMoney = (value, currency) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: currency || "GBP",
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency || ""}`.trim();
  }
};

const formatDay = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

const byOldest = (a, b) =>
  String(a.transaction_date || a.created_date || "").localeCompare(String(b.transaction_date || b.created_date || ""));

export const listLinkedAccounts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ clientEmail: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const email = await subjectEmail(db, actor, data.clientEmail);
    const rows = await db.entities.LinkedAccount.filter({ client_email: email });
    return { items: sortNewest(rows.filter((row) => row.status !== "unlinked")) };
  });

export const linkAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      kind: z.enum(["exchange", "bank", "wallet"]),
      institution: z.string().min(1).max(120),
      region: z.string().max(80).optional(),
      country: z.string().max(80).optional(),
      currency: z.string().max(6).optional(),
      balance: z.number().min(0).max(1e12).optional(),
      clientEmail: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertActive(actor);
    const email = await subjectEmail(db, actor, data.clientEmail);

    const profiles = await db.entities.ClientProfile.filter({ user_email: email });
    const profile = profiles[0] || null;

    const rows = await db.entities.LinkedAccount.filter({
      client_email: email,
      kind: data.kind,
      institution: data.institution,
    });
    const existing = rows.find((row) => row.status !== "unlinked") || null;

    const payload = {
      client_email: email,
      client_name: profile?.full_name || actor.name || email,
      kind: data.kind,
      institution: data.institution,
      region: data.region || "",
      country: data.country || "",
      currency: (data.currency || "").toUpperCase(),
      balance: data.balance ?? 0,
      reference: existing?.reference || makeRef("NM"),
      status: "linked",
      linked_at: existing?.linked_at || today(),
      is_demo: !!profile?.is_demo,
    };

    const saved = existing
      ? await db.entities.LinkedAccount.update(existing.id, payload)
      : await db.entities.LinkedAccount.create(payload);

    await writeAudit(db, actor, {
      action: "linked_account.linked",
      entity_type: "LinkedAccount",
      entity_id: saved.id,
      detail: `${data.kind} · ${data.institution}`,
      client_email: email,
      is_demo: !!profile?.is_demo,
    });

    return saved;
  });

export const unlinkAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertActive(actor);
    const record = await db.entities.LinkedAccount.get(data.id).catch(() => null);
    if (!record) return { ok: true };
    await assertClientAccess(db, actor, record.client_email);

    const saved = await db.entities.LinkedAccount.update(data.id, { status: "unlinked" });

    await writeAudit(db, actor, {
      action: "linked_account.unlinked",
      entity_type: "LinkedAccount",
      entity_id: data.id,
      detail: `${record.kind} · ${record.institution} unlinked`,
      client_email: record.client_email,
      is_demo: record.is_demo,
    });

    return saved;
  });

// Whitelisting is a client action only once the desk has unlocked it on the link.
export const whitelistAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const record = await db.entities.LinkedAccount.get(data.id).catch(() => null);
    if (!record) throw fail("That account is not on this file", 404);
    await assertClientAccess(db, actor, record.client_email);
    if (!record.whitelist_unlocked && !actor.isStaff) {
      throw fail("Your agent has not unlocked whitelisting for this account yet", 403);
    }

    const saved = await db.entities.LinkedAccount.update(data.id, {
      whitelisted: true,
      whitelisted_at: new Date().toISOString(),
    });

    await writeAudit(db, actor, {
      action: "linked_account.whitelisted",
      entity_type: "LinkedAccount",
      entity_id: data.id,
      detail: `${record.kind} · ${record.institution} whitelisted`,
      client_email: record.client_email,
      is_demo: record.is_demo,
    });

    return saved;
  });

// The desk unlocks (or locks again) whitelisting on one link.
export const setWhitelistUnlock = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1), unlocked: z.boolean() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    if (!actor.isStaff) throw fail("Staff only", 403);
    const record = await db.entities.LinkedAccount.get(data.id).catch(() => null);
    if (!record) throw fail("Account not found", 404);
    await assertClientAccess(db, actor, record.client_email);

    const saved = await db.entities.LinkedAccount.update(data.id, {
      whitelist_unlocked: data.unlocked,
      ...(data.unlocked ? {} : { whitelisted: false, whitelisted_at: null }),
    });

    await writeAudit(db, actor, {
      action: data.unlocked ? "linked_account.whitelist_unlocked" : "linked_account.whitelist_locked",
      entity_type: "LinkedAccount",
      entity_id: data.id,
      detail: `${record.kind} · ${record.institution} whitelist ${data.unlocked ? "unlocked" : "locked"}`,
      client_email: record.client_email,
      is_demo: record.is_demo,
    });

    return saved;
  });

export const listDocumentRequests = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ clientEmail: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const email = await subjectEmail(db, actor, data.clientEmail);
    const rows = await db.entities.DocumentRequest.filter({ client_email: email });
    return { items: sortNewest(rows) };
  });

function buildSourceOfFunds({ profile, account, caseRef, amount, currency, crypto, transactions }) {
  const cur = currency || account.currency || "GBP";
  const cryptoRows = [...crypto].sort(byOldest);
  const txRows = [...transactions].sort(byOldest);
  const firstCrypto = cryptoRows[0];
  const firstTxn = txRows[0];

  const lines = [
    "SOURCE OF FUNDS STATEMENT",
    "",
    `Client: ${profile.full_name || profile.user_email}`,
    `Email: ${profile.user_email}`,
    `Case: ${caseRef || "—"}`,
    `Account covered: ${account.institution}${account.region ? ` · ${account.region}` : ""}`,
    `Account reference: ${account.reference || "—"}`,
    `Linked on: ${formatDay(account.linked_at || account.created_date)}`,
    `Issued: ${formatDay(new Date().toISOString())}`,
    "",
    "1. AMOUNT THIS STATEMENT COVERS",
    `${formatMoney(amount, cur)} held at ${account.institution}.`,
    account.balance
      ? `Balance declared by the client when the account was linked: ${formatMoney(account.balance, account.currency || cur)}.`
      : "No balance was declared when the account was linked.",
    "",
    "2. FIRST AMOUNT RECORDED",
  ];

  if (firstCrypto) {
    lines.push(
      `${formatDay(firstCrypto.transaction_date || firstCrypto.created_date)} · ${firstCrypto.asset} ${Number(firstCrypto.quantity || 0)} · ${formatMoney(firstCrypto.original_usd, "USD")} · ${firstCrypto.verification_status || "client reported"}`,
    );
  }
  if (firstTxn) {
    lines.push(
      `${formatDay(firstTxn.transaction_date || firstTxn.created_date)} · ${firstTxn.direction} · ${firstTxn.counterparty || "—"} · ${formatMoney(firstTxn.reported_amount ?? firstTxn.documented_amount, firstTxn.currency || cur)}`,
    );
  }
  if (!firstCrypto && !firstTxn) lines.push("No earlier entry is recorded on this file.");

  lines.push("", "3. TRADING HISTORY");
  if (cryptoRows.length === 0) lines.push("No trading entries are recorded on this file.");
  cryptoRows.slice(0, 12).forEach((row) => {
    lines.push(
      `${formatDay(row.transaction_date || row.created_date)} · ${row.asset} ${Number(row.quantity || 0)} · ${formatMoney(row.original_usd, "USD")} · ${row.verification_status || "client reported"}`,
    );
  });

  lines.push("", "4. TRANSACTION HISTORY");
  if (txRows.length === 0) lines.push("No traced transactions are recorded on this file.");
  txRows.slice(0, 12).forEach((row) => {
    lines.push(
      `${formatDay(row.transaction_date || row.created_date)} · ${row.direction} · ${row.counterparty || "—"} · ${formatMoney(row.reported_amount ?? row.documented_amount ?? row.verified_amount, row.currency || cur)} · ${row.verification_status || "client reported"}`,
    );
  });

  lines.push(
    "",
    "5. BASIS OF THIS STATEMENT",
    "Every figure above is taken from records already held on this file when the statement was requested. Entries marked client reported have not yet been evidenced; entries marked documented or verified are supported by documents held by the desk.",
    "",
    "This statement describes the records on file. It is not a valuation, a guarantee of recovery, and not a payment instruction.",
  );

  return lines.join("\n");
}

function buildInsurance({ profile, account, caseRef, amount, currency }) {
  const cur = currency || account.currency || "GBP";
  return [
    "INSURANCE CERTIFICATE REQUEST",
    "",
    `Client: ${profile.full_name || profile.user_email}`,
    `Case: ${caseRef || "—"}`,
    `Account covered: ${account.institution}${account.region ? ` · ${account.region}` : ""}`,
    `Account reference: ${account.reference || "—"}`,
    `Issued: ${formatDay(new Date().toISOString())}`,
    "",
    "1. AMOUNT REQUESTED",
    `${formatMoney(amount, cur)} held at ${account.institution}.`,
    "",
    "2. WHY A CERTIFICATE IS NEEDED",
    "The receiving institution asks for a certificate covering this amount before the funds on the account can be released or moved.",
    "",
    "3. STATUS",
    "Requested from the desk. The certificate is issued once the amount is confirmed against the statements on file, and it covers the confirmed amount only.",
    "",
    "This document records a request. It is not itself an insurance policy.",
  ].join("\n");
}

export const requestDocument = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      type: z.enum(["insurance_certificate", "source_of_funds"]),
      linkedAccountId: z.string().min(1),
      amount: z.number().positive().max(1e12),
      currency: z.string().max(6).optional(),
      clientEmail: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertActive(actor);
    const email = await subjectEmail(db, actor, data.clientEmail);

    const account = await db.entities.LinkedAccount.get(data.linkedAccountId).catch(() => null);
    if (!account || account.status === "unlinked") throw fail("Linked account not found", 404);
    if (normalizeEmail(account.client_email) !== email) throw fail("That account is not on this file", 403);

    const [profiles, cases, crypto, transactions] = await Promise.all([
      db.entities.ClientProfile.filter({ user_email: email }),
      db.entities.Case.filter({ client_email: email }),
      db.entities.CryptoRecord.filter({ client_email: email }),
      db.entities.TransactionRecord.filter({ client_email: email }),
    ]);

    const profile = profiles[0] || { full_name: account.client_name || email, user_email: email };
    const caseRef = sortNewest(cases)[0]?.reference || "";
    const currency = String(data.currency || account.currency || "GBP").toUpperCase().slice(0, 4);

    const body = profile.is_demo ? "DEMONSTRATION ONLY\n\n" + (data.type === "insurance_certificate"
        ? buildInsurance({ profile, account, caseRef, amount: data.amount, currency })
        : buildSourceOfFunds({
            profile,
            account,
            caseRef,
            amount: data.amount,
            currency,
            crypto,
            transactions,
          })) : "Request received. Any statement can be issued once supporting documents have been reviewed.";

    const saved = await db.entities.DocumentRequest.create({
      client_email: email,
      client_name: profile.full_name || email,
      case_reference: caseRef,
      type: data.type,
      linked_account_id: account.id,
      scope_name: account.institution,
      scope_kind: account.kind,
      amount: data.amount,
      currency,
      reference: makeRef("DR"),
      title:
        data.type === "insurance_certificate"
          ? `Insurance certificate · ${account.institution}`
          : `Source of funds · ${account.institution}`,
      body,
      status: profile.is_demo ? "issued" : "requested",
      requested_at: today(),
      issued_at: profile.is_demo ? new Date().toISOString() : "",
      is_demo: !!profile.is_demo,
    });

    await writeAudit(db, actor, {
      action: "document_request.created",
      entity_type: "DocumentRequest",
      entity_id: saved.id,
      detail: `${saved.title} · ${formatMoney(data.amount, currency)}`,
      client_email: email,
      is_demo: !!profile.is_demo,
    });

    await pushNotification(db, email, {
      title: saved.title,
      body: `Document request ${saved.reference} was recorded.`,
      type: "document",
      link: "/portal/documents",
      is_demo: !!profile.is_demo,
    });

    return saved;
  });

export const linkColdWallet = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      provider: z.string().min(1).max(80),
      network: z.enum(["bitcoin", "ethereum", "tron", "bsc"]),
      address: z.string().min(10).max(120),
      label: z.string().max(80).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertActive(actor);
    if (actor.isStaff) throw fail("Only the client can submit their own wallet", 403);

    const network = NETWORKS[data.network];
    if (!network) throw fail("Unknown network");

    const check = validateAddress(data.network, data.address);
    if (!check.ok) throw fail(check.message);

    const email = normalizeEmail(actor.email);
    const profiles = await db.entities.ClientProfile.filter({ user_email: email });
    const profile = profiles[0] || null;

    const duplicates = await db.entities.PersonalWalletAddress.filter({
      client_email: email,
      network: data.network,
      address: check.address,
    });
    if (duplicates.some((row) => !row.archived)) {
      throw fail("This address is already on your file");
    }

    const saved = await db.entities.PersonalWalletAddress.create({
      client_email: email,
      client_name: profile?.full_name || actor.name || email,
      asset: network.asset,
      network: data.network,
      address: check.address,
      label: `${data.provider}${data.label ? ` · ${data.label}` : ""}`,
      evidence: "Submitted by the client in the portal",
      ownership_status: "pending",
      added_date: today(),
      updated_by: email,
      archived: false,
      is_demo: !!profile?.is_demo,
    });

    await writeAudit(db, actor, {
      action: "wallet_address.submitted",
      entity_type: "PersonalWalletAddress",
      entity_id: saved.id,
      detail: `${network.asset} · ${network.label} · ${check.address.slice(0, 12)}…`,
      client_email: email,
      is_demo: !!profile?.is_demo,
    });

    return saved;
  });