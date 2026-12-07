import { adminDb } from "./firebase-admin.server";
import { verifyUpload } from "./files.server";
import { FIAT_CODES, fiatRate, getFiatRates } from "./fx.server";
import { limitRequest } from "./rate-limit.server";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  assertAdmin,
  assertStaff,
  clientResearchRecord,
  canManageCase,
  normalizeEmail,
  pushNotification,
  reference,
  resolveActor,
  sortNewest,
  writeAudit,
} from "@/lib/dash-authz";
import {
  ASSET_CODES,
  NETWORKS,
  RECORD_SIGN,
  buildAssetRows,
  documentedHoldings,
  round,
  validateAddress,
} from "@/lib/crypto-assets";
import { caseTotals, periodOf } from "@/lib/case-totals";
import { buildClientBalances } from "@/lib/client-balances.server";
import { loadRates } from "@/lib/market-rates.server";
import { loadPriceSeries } from "@/lib/price-history.server";
import { buildTradesFromPrices } from "@/lib/trading-history";

export const ASSETS = [
  { code: "BTC", id: "bitcoin", decimals: 8 },
  { code: "ETH", id: "ethereum", decimals: 8 },
  { code: "USDT", id: "tether", decimals: 2 },
];

// The isolated demonstration wallet lives under these literals and is never
// attached to a client account.
const DEMO_CASE_ID = "demo-wallet";
const DEMO_REFERENCE = "DEMO-WALLET";
const DEMO_OWNER = "demo-wallet";
const DEMO_SEED = { BTC: 0.1, ETH: 0.7, USDT: 500 };

const actorFor = async (context) => {
  const services = context.getServices();
  return { services, db: services.data, actor: await resolveActor(services, context.user) };
};

// Prices come from the server-only market module: CoinGecko, then Coinbase and
// Kraken as fallbacks, cached for 60 seconds with a stale-quote fallback.
export const getMarketRates = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ force: z.boolean().optional() }))
  .handler(async ({ data, context }) => {
    if (data?.force) await limitRequest("market-refresh", context.user.id, 4);
    return loadRates({ force: !!data?.force });
  });

const priceOf = (rates, code) => (rates?.assets || []).find((item) => item.code === code) || { usd: 0, eur: 0, gbp: 0 };
// A record is numbered from its case number, so the two always match: the case
// RC-2026-0151 holds the records CR-2026-0151-1, CR-2026-0151-2 and so on.
const publicId = (caseReference, index = 1) => {
  const base = String(caseReference || "").trim().replace(/^RC-/, "CR-");
  if (!base) return `CR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  return `${base}-${index}`;
};
const today = () => new Date().toISOString().slice(0, 10);

/* ------------------------------------------------------------------ portfolio */

/**
 * The signed-in client's estimated research valuation. Quantities come from the
 * research records, never from a demo balance, and the fiat currency is the one
 * remembered on the profile.
 */
export const getPortfolio = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ currency: z.enum(["USD", "EUR", "GBP"]).optional(), email: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const rates = await loadRates();

    const email = actor.isAdmin && data.email ? normalizeEmail(data.email) : actor.email;
    const [records, addresses] = await Promise.all([
      db.entities.CryptoRecord.filter({ client_email: email }),
      db.entities.CryptoAddress.filter({ client_email: email }),
    ]);

    const targetProfiles = email !== actor.email ? await db.entities.ClientProfile.filter({ user_email: email }) : [];
    const profile = email === actor.email ? actor.profile : targetProfiles[0];
    const isDemo = Boolean(profile?.is_demo);
    const research = records.filter((record) => record.case_id !== DEMO_CASE_ID && Boolean(record.is_demo) === isDemo);
    const currency = data.currency || profile?.preferred_currency || "USD";
    const holdings = documentedHoldings(research);
    const portfolio = buildAssetRows(holdings, rates, currency);

    return {
      currency,
      email,
      portfolio,
      mainAccountStatus: profile?.main_account_status || "suspended",
      records: sortNewest(research).map(clientResearchRecord),
      balances: await buildClientBalances(research, currency),
      rates: { source: rates.source, fetchedAt: rates.fetchedAt, stale: !!rates.stale },
      recent: sortNewest(research).slice(0, 5).map(clientResearchRecord),
      addresses: sortNewest(addresses.filter((row) => !row.is_demo && !isDemo)),
      recordCount: research.length,
      isDemo,
    };
  });

export const setPreferredCurrency = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ currency: z.enum(["USD", "EUR", "GBP"]) }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    if (!actor.profile) return { currency: data.currency };
    const saved = await db.entities.ClientProfile.update(actor.profile.id, { preferred_currency: data.currency });
    return { currency: saved.preferred_currency || data.currency };
  });

/* ------------------------------------------------------------ research records */

const recordInput = z.object({
  // Either an existing case, or a client: a record opened from the client file
  // gets a case of its own, numbered under that client's CID.
  caseId: z.string().optional(),
  caseReference: z.string().max(40).optional(),
  clientEmail: z.string().email().optional(),
  company: z.string().max(200).optional(),
  asset: z.string().min(2).max(12),
  quantity: z.number().min(0).max(1_000_000_000),
  recordType: z
    .enum(["deposit", "withdrawal", "trading", "transfer", "adjustment", "correction", "research", "deposit_withdrawal"])
    .optional(),
  bank: z.string().max(120).optional(),
  exchange: z.string().max(120).optional(),
  lostAmount: z.number().min(0).max(1_000_000_000).optional(),
  targetAmount: z.number().min(0).max(1_000_000_000).optional(),
  confirmedAmount: z.number().min(0).max(1_000_000_000).optional(),
  departmentConfirmed: z.literal(true).optional(),
  // A figure the desk types in by hand; it never follows from the record.
  unconfirmedProfit: z.number().min(0).max(1_000_000_000).optional(),
  description: z.string().max(1000).optional(),
  internalComment: z.string().max(4000).optional(),
  transactionDate: z.string().max(40).optional(),
  transactionEndDate: z.string().max(40).optional(),
  txHash: z.string().max(300).optional(),
  evidenceSource: z.string().max(500).optional(),
  evidenceUri: z.string().max(180).optional(),
  verificationStatus: z.enum([
    "client_reported",
    "documented",
    "verified",
    "confirmed_recovery",
    "confirmed",
    "unconfirmed",
    "under_investigation",
  ]),
  notes: z.string().max(4000).optional(),
  // The activity the desk approved in the preview, stored exactly as shown.
  tradingHistory: z
    .array(
      z.object({
        at: z.string().max(40),
        type: z.enum(["deposit", "buy", "sell"]),
        price: z.number(),
        quantity: z.number(),
        value: z.number(),
        profit: z.number().optional(),
      }),
    )
    .max(200)
    .optional(),
  supersedes: z.string().optional(),
});

// The next case number of the year, shown before the record is saved so the desk
// can quote it. A client has one CID and as many cases as they have records.
export const nextCaseReference = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({}))
  .handler(async ({ context }) => {
    const { db, actor } = await actorFor(context);
    assertStaff(actor);
    const cases = await db.entities.Case.filter({});
    const prefix = `RC-${new Date().getUTCFullYear()}-`;
    const highest = cases.reduce((top, item) => {
      const ref = String(item.reference || "");
      if (!ref.startsWith(prefix)) return top;
      const number = Number(ref.slice(prefix.length));
      return Number.isFinite(number) && number > top ? number : top;
    }, 1000);
    return { reference: `${prefix}${highest + 1}` };
  });

/**
 * A new research record. Financial fields are never edited in place: a change
 * to a quantity or a valuation is stored as its own correction entry.
 */
export const saveCryptoRecord = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(recordInput)
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertStaff(actor);

    const verified = ["verified", "confirmed_recovery"].includes(data.verificationStatus);
    if (data.confirmedAmount > 0 && (!actor.isAdmin || !data.departmentConfirmed)) {
      throw Object.assign(new Error("An administrator must attest to department confirmation"), { status: actor.isAdmin ? 400 : 403 });
    }
    if (verified && (!data.evidenceSource?.trim() || !data.evidenceUri)) {
      throw Object.assign(new Error("Attach a supporting document before marking a record verified"), { status: 400 });
    }
    if (data.evidenceUri) await verifyUpload(context.user.id, data.evidenceUri);

    let matter = data.caseId ? await db.entities.Case.get(data.caseId).catch(() => null) : null;
    if (data.caseId && !matter) throw Object.assign(new Error("Case not found"), { status: 404 });
    if (matter && !canManageCase(actor, matter)) throw Object.assign(new Error("Forbidden"), { status: 403 });

    if (data.tradingHistory?.length && data.recordType !== "deposit_withdrawal" && !matter?.is_demo) {
      throw Object.assign(new Error("Generated scenarios can be saved only on demonstration cases"), { status: 400 });
    }

    // A record opened straight from the client file gets a case of its own, so the
    // client keeps one CID and gains one case number per record.
    if (!matter) {
      const email = normalizeEmail(data.clientEmail || "");
      if (!email) throw Object.assign(new Error("A client is required to open a case"), { status: 400 });
      const [client] = await db.entities.ClientProfile.filter({ user_email: email });
      if (!client || client.role !== "client" || (actor.role === "agent" && client.assigned_agent_email !== actor.email)) {
        throw Object.assign(new Error("Client not found"), { status: 404 });
      }
      if (client.is_demo) throw Object.assign(new Error("Use the demonstration wallet for this account"), { status: 400 });
      const caseReference = data.caseReference || reference("RC");
      // The case is named after the company the record happened with, followed by
      // its own case number, so the file reads at a glance.
      matter = await db.entities.Case.create({
        reference: caseReference,
        title: data.company
          ? `${data.company} - ${caseReference}`
          : `${data.asset} ${data.recordType || "research"} record`,
        description: data.description || "",
        country: "",
        platform: "Record",
        value: "",
        status: "new",
        progress: 5,
        latest_update: "Case opened with a record.",
        client_email: email,
        client_name: "",
        agent: actor.role === "agent" ? actor.name : "",
        agent_email: actor.role === "agent" ? actor.email : "",
        opened_date: today(),
        accounts: [],
        accounts_verified: 0,
        is_demo: false,
      });
      await writeAudit(db, actor, {
        action: "case.created",
        entity_type: "Case",
        entity_id: matter.id,
        detail: `Case ${matter.reference} opened with a ${data.asset} record`,
        case_id: matter.id,
        client_email: email,
      });
    }

    if (verified && !(data.quantity > 0)) {
      throw Object.assign(new Error("A verified record needs a token quantity"), { status: 400 });
    }
    if (data.recordType === "correction" && !data.supersedes) {
      throw Object.assign(new Error("A correction must reference the record it replaces"), { status: 400 });
    }

    const rates = await loadRates();
    const quote = priceOf(rates, data.asset);
    const usdPrice = Number(quote.usd) || 0;
    // A missing market price is never stored as a zero valuation.
    if (!(usdPrice > 0)) {
      throw Object.assign(
        new Error("The market price for this asset is unavailable, so the record was not saved"),
        { status: 400 },
      );
    }
    const quantity = round(data.quantity, 8);
    if (!(quantity > 0)) {
      throw Object.assign(new Error("Enter a quantity or a USD value greater than zero"), { status: 400 });
    }
    const usd = round(quantity * usdPrice, 2);
    const onChain = data.verificationStatus === "verified" && String(data.txHash || "").trim();
    const siblings = await db.entities.CryptoRecord.filter({ case_id: matter.id });
    if (data.supersedes && (!siblings.some((row) => row.id === data.supersedes && row.asset === data.asset)
      || siblings.some((row) => row.supersedes === data.supersedes))) {
      throw Object.assign(new Error("The correction must reference an active record for this case and asset"), { status: 400 });
    }

    const payload = {
      public_id: publicId(matter.reference, siblings.length + 1),
      case_id: matter.id,
      case_reference: matter.reference,
      company: data.company || "",
      client_email: normalizeEmail(matter.client_email),
      asset: data.asset,
      record_type: data.recordType || "research",
      bank: data.bank || "",
      exchange: data.exchange || "",
      lost_amount: data.lostAmount || 0,
      target_amount: data.targetAmount || 0,
      ...(data.confirmedAmount > 0 && {
        confirmed_amount: round(data.confirmedAmount, 2),
        confirmed_by: actor.email,
        confirmed_at: new Date().toISOString(),
      }),
      unconfirmed_profit: data.unconfirmedProfit || 0,
      trading_history: data.tradingHistory || [],
      trading_history_simulated: Boolean(data.tradingHistory?.length) && data.recordType !== "deposit_withdrawal",
      entry_source: onChain ? "blockchain" : "administrator",
      quantity,
      original_usd: usd,
      original_eur: round(usdPrice ? usd * (quote.eur / usdPrice) : 0, 2),
      original_gbp: round(usdPrice ? usd * (quote.gbp / usdPrice) : 0, 2),
      price_at_creation: usdPrice,
      price_source: rates.source || "Market data",
      description: data.description || "",
      internal_comment: data.internalComment || "",
      supersedes: data.supersedes || "",
      transaction_date: data.transactionDate || "",
      transaction_end_date: data.transactionEndDate || "",
      tx_hash: data.txHash || "",
      evidence_source: data.evidenceSource || "",
      evidence_uri: data.evidenceUri || "",
      trading_history_verified: false,
      verification_status: data.verificationStatus,
      notes: data.notes || "",
      responsible_email: actor.email,
      verified_by: verified ? actor.email : "",
      verified_date: verified ? today() : "",
      is_demo: !!matter.is_demo,
    };

    const saved = await db.entities.CryptoRecord.create(payload);

    await writeAudit(db, actor, {
      action: data.supersedes ? "crypto.corrected" : "crypto.created",
      entity_type: "CryptoRecord",
      entity_id: saved.id,
      detail: `${saved.public_id} · ${data.asset} ${quantity} · ${data.verificationStatus}`,
      case_id: matter.id,
      client_email: matter.client_email,
      is_demo: matter.is_demo,
    });

    if (matter.client_email) {
      await pushNotification(db, matter.client_email, {
        title: data.supersedes ? "Research record corrected" : "New research record",
        body: `${data.asset} entry added to ${matter.reference}`,
        type: "system",
        link: "/portal/valuation",
      }).catch(() => null);
    }

    return saved;
  });

/** Metadata only: verification, comments and evidence. Never the amounts. */
export const updateCryptoRecordMeta = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      verificationStatus: z.enum(["client_reported", "documented", "verified", "confirmed_recovery"]).optional(),
      internalComment: z.string().max(4000).optional(),
      description: z.string().max(1000).optional(),
      evidenceSource: z.string().max(500).optional(),
      txHash: z.string().max(300).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertStaff(actor);
    const current = await db.entities.CryptoRecord.get(data.id).catch(() => null);
    if (!current) throw Object.assign(new Error("Not found"), { status: 404 });
    const matter = await db.entities.Case.get(current.case_id).catch(() => null);
    if (!matter || !canManageCase(actor, matter)) throw Object.assign(new Error("Forbidden"), { status: 403 });

    const patch = {};
    if (data.verificationStatus) {
      const verified = ["verified", "confirmed_recovery"].includes(data.verificationStatus);
      const evidence = data.evidenceSource ?? current.evidence_source;
      if (verified && (!String(evidence || "").trim() || !current.evidence_uri)) {
        throw Object.assign(new Error("Supporting evidence is required before a record can be verified"), { status: 400 });
      }
      patch.verification_status = data.verificationStatus;
      patch.verified_by = verified ? actor.email : "";
      patch.verified_date = verified ? today() : "";
    }
    if (data.internalComment !== undefined) patch.internal_comment = data.internalComment;
    if (data.description !== undefined) patch.description = data.description;
    if (data.evidenceSource !== undefined) patch.evidence_source = data.evidenceSource;
    if (data.txHash !== undefined) patch.tx_hash = data.txHash;

    const saved = await db.entities.CryptoRecord.update(data.id, patch);
    await writeAudit(db, actor, {
      action: "crypto.metadata_updated",
      entity_type: "CryptoRecord",
      entity_id: data.id,
      detail: `${current.public_id || current.id}: ${Object.keys(patch).join(", ")}`,
      case_id: current.case_id,
      client_email: current.client_email,
      is_demo: current.is_demo,
    });
    return saved;
  });

/**
 * The money a case carries, corrected by the desk: the lost amount, the target
 * balance and the hand-entered unconfirmed profit. Verification, evidence and
 * the activity itself are untouched.
 */
export const updateRecordAmounts = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      lostAmount: z.number().min(0).max(1_000_000_000).optional(),
      targetAmount: z.number().min(0).max(1_000_000_000).optional(),
      confirmedAmount: z.number().min(0).max(1_000_000_000).optional(),
      departmentConfirmed: z.literal(true).optional(),
      unconfirmedProfit: z.number().min(0).max(1_000_000_000).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertStaff(actor);

    const record = await db.entities.CryptoRecord.get(data.id).catch(() => null);
    if (!record) throw Object.assign(new Error("Record not found"), { status: 404 });
    const matter = record.case_id ? await db.entities.Case.get(record.case_id).catch(() => null) : null;
    if (!matter || !canManageCase(actor, matter)) throw Object.assign(new Error("Forbidden"), { status: 403 });

    const patch = {};
    if (data.lostAmount !== undefined && round(data.lostAmount, 2) !== (record.lost_amount ?? 0)) patch.lost_amount = round(data.lostAmount, 2);
    if (data.targetAmount !== undefined && round(data.targetAmount, 2) !== (record.target_amount ?? 0)) patch.target_amount = round(data.targetAmount, 2);
    if (data.confirmedAmount !== undefined && round(data.confirmedAmount, 2) !== (record.confirmed_amount ?? 0)) {
      if (!actor.isAdmin || (data.confirmedAmount > 0 && !data.departmentConfirmed)) {
        throw Object.assign(new Error("An administrator must attest to department confirmation"), { status: actor.isAdmin ? 400 : 403 });
      }
      patch.confirmed_amount = round(data.confirmedAmount, 2);
      patch.confirmed_by = data.confirmedAmount > 0 ? actor.email : "";
      patch.confirmed_at = data.confirmedAmount > 0 ? new Date().toISOString() : "";
      patch.confirmed_evidence_source = "";
      patch.confirmed_evidence_uri = "";
    }
    if (data.unconfirmedProfit !== undefined && round(data.unconfirmedProfit, 2) !== (record.unconfirmed_profit ?? 0)) patch.unconfirmed_profit = round(data.unconfirmedProfit, 2);
    if (!Object.keys(patch).length) return record;
    const previous = {
      lost_amount: record.lost_amount ?? 0,
      target_amount: record.target_amount ?? 0,
      confirmed_amount: record.confirmed_amount ?? 0,
      unconfirmed_profit: record.unconfirmed_profit ?? 0,
    };
    const saved = await db.entities.CryptoRecord.update(record.id, patch);
    await writeAudit(db, actor, {
      action: "crypto.amounts_updated",
      entity_type: "CryptoRecord",
      entity_id: record.id,
      detail: `${record.public_id || record.id}: ${Object.keys(patch).join(", ")}`,
      previous_value: JSON.stringify(previous),
      new_value: JSON.stringify({
        lost_amount: saved.lost_amount ?? 0,
        target_amount: saved.target_amount ?? 0,
        confirmed_amount: saved.confirmed_amount ?? 0,
        unconfirmed_profit: saved.unconfirmed_profit ?? 0,
      }),
      reason: data.departmentConfirmed && patch.confirmed_amount > 0
        ? "Department confirmation recorded by administrator"
        : "Case amounts updated",
      evidence_uri: record.evidence_uri || "",
      case_id: record.case_id,
      client_email: record.client_email,
      is_demo: record.is_demo,
    });
    return saved;
  });

/**
 * The client's file, case by case: every case with its records and the three
 * figures it carries, plus the totals of the whole file.
 */
export const getCaseLedger = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ email: z.string().email().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const email = actor.isAdmin && data.email ? normalizeEmail(data.email) : actor.email;

    const [matters, records] = await Promise.all([
      db.entities.Case.filter({ client_email: email }),
      db.entities.CryptoRecord.filter({ client_email: email }),
    ]);

    const research = sortNewest(records.filter((record) => record.case_id !== DEMO_CASE_ID));

    return {
      email,
      totals: caseTotals(research),
      cases: sortNewest(matters).map((matter) => {
        const own = research.filter((record) => record.case_id === matter.id);
        return {
          id: matter.id,
          reference: matter.reference,
          title: matter.title || matter.platform || matter.reference,
          status: matter.status,
          progress: matter.progress ?? 0,
          agent: matter.agent || "",
          opened_date: matter.opened_date || matter.created_date,
          period: periodOf(own),
          totals: caseTotals(own),
          records: actor.isStaff ? own : own.map(clientResearchRecord),
        };
      }),
    };
  });

export const listCryptoRecords = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ caseId: z.string().optional(), clientEmail: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const query = {};
    if (data.caseId) query.case_id = data.caseId;
    if (data.clientEmail) query.client_email = normalizeEmail(data.clientEmail);

    const rows = await db.entities.CryptoRecord.filter(query);

    if (actor.isAdmin) return sortNewest(rows);
    if (actor.role === "agent") {
      const assigned = await db.entities.Case.filter({ agent_email: actor.email });
      const ids = new Set(assigned.map((record) => record.id));
      return sortNewest(rows.filter((row) => ids.has(row.case_id)));
    }
    return sortNewest(rows.filter((row) => normalizeEmail(row.client_email) === actor.email && Boolean(row.is_demo) === Boolean(actor.user.is_demo))).map(clientResearchRecord);
  });

/**
 * Filtered, paginated history. scope "client" is the signed-in client's own
 * records, "research" is the staff research history, "demo" the simulated wallet.
 */
export const getCryptoHistory = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      scope: z.enum(["client", "research", "demo"]).optional(),
      clientEmail: z.string().optional(),
      caseId: z.string().optional(),
      asset: z.string().optional(),
      type: z.string().optional(),
      from: z.string().optional(),
      to: z.string().optional(),
      search: z.string().optional(),
      page: z.number().optional(),
      pageSize: z.number().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const scope = data.scope || "client";
    if (scope !== "client") assertStaff(actor);
    if (scope === "demo") assertAdmin(actor);

    const query = {};
    if (scope === "demo") {
      query.case_id = DEMO_CASE_ID;
    } else if (data.clientEmail) {
      query.client_email = normalizeEmail(data.clientEmail);
    } else if (scope === "client") {
      query.client_email = actor.email;
    }

    let rows = await db.entities.CryptoRecord.filter(query);

    if (scope === "research") {
      rows = rows.filter((row) => row.case_id !== DEMO_CASE_ID);
      if (!actor.isAdmin) {
        const assigned = await db.entities.Case.filter({ agent_email: actor.email });
        const ids = new Set(assigned.map((record) => record.id));
        rows = rows.filter((row) => ids.has(row.case_id));
      }
    }
    if (scope === "client") {
      rows = rows.filter((row) => row.case_id !== DEMO_CASE_ID && normalizeEmail(row.client_email) === actor.email && Boolean(row.is_demo) === Boolean(actor.user.is_demo));
    }
    if (data.caseId) rows = rows.filter((row) => row.case_id === data.caseId);
    if (data.asset) rows = rows.filter((row) => row.asset === data.asset);
    if (data.type) rows = rows.filter((row) => (row.record_type || "research") === data.type);

    const from = data.from ? new Date(data.from).getTime() : null;
    const to = data.to ? new Date(data.to).getTime() + 86399999 : null;
    if (from || to) {
      rows = rows.filter((row) => {
        const stamp = new Date(row.transaction_date || row.created_date).getTime();
        if (Number.isNaN(stamp)) return false;
        if (from && stamp < from) return false;
        if (to && stamp > to) return false;
        return true;
      });
    }

    const needle = String(data.search || "").trim().toLowerCase();
    if (needle) {
      rows = rows.filter((row) =>
        [
          row.public_id,
          row.description,
          row.internal_comment,
          row.tx_hash,
          row.case_reference,
          row.asset,
          row.evidence_source,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(needle)),
      );
    }

    const ordered = sortNewest(rows);
    const pageSize = Math.min(Math.max(Number(data.pageSize) || 10, 5), 100);
    const pages = Math.max(1, Math.ceil(ordered.length / pageSize));
    const page = Math.min(Math.max(Number(data.page) || 1, 1), pages);

    return {
      items: ordered.slice((page - 1) * pageSize, page * pageSize).map((row) => actor.isStaff ? row : clientResearchRecord(row)),
      viewerIsAdmin: actor.isAdmin,
      total: ordered.length,
      page,
      pageSize,
      pages,
      totals: ASSET_CODES.map((code) => ({
        asset: code,
        count: ordered.filter((row) => row.asset === code).length,
      })),
    };
  });

export const getCryptoRecord = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const record = await db.entities.CryptoRecord.get(data.id).catch(() => null);
    if (!record) return null;
    if (actor.isAdmin) return record;
    if (actor.role === "agent") {
      const matter = await db.entities.Case.get(record.case_id).catch(() => null);
      return matter && canManageCase(actor, matter) ? record : null;
    }
    return normalizeEmail(record.client_email) === actor.email && Boolean(record.is_demo) === Boolean(actor.user.is_demo) ? clientResearchRecord(record) : null;
  });

export const deleteCryptoRecord = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const record = await db.entities.CryptoRecord.get(data.id).catch(() => null);
    if (!record) return { ok: true };
    const records = adminDb.collection("cryptoRecords");
    const removedAt = new Date().toISOString();
    await adminDb.runTransaction(async (transaction) => {
      const chain = [];
      const visited = new Set();
      let id = record.id;
      while (id && !visited.has(id)) {
        visited.add(id);
        const entry = await transaction.get(records.doc(id));
        if (!entry.exists || entry.data().case_id !== record.case_id || entry.data().client_email !== record.client_email) break;
        if (!entry.data().removed_at) chain.push(entry.ref);
        id = entry.data().supersedes;
      }
      for (const entry of chain) {
        transaction.update(entry, { removed_at: removedAt, removed_by: actor.email });
      }
    });
    await writeAudit(db, actor, {
      action: "crypto.deleted",
      entity_type: "CryptoRecord",
      entity_id: data.id,
      detail: `${record.public_id || data.id} · ${record.asset} ${record.quantity} removed by an administrator`,
      case_id: record.case_id,
      client_email: record.client_email,
      is_demo: record.is_demo,
    });
    return { ok: true };
  });

/* --------------------------------------------------------- blockchain addresses */

const addressInput = z.object({
  id: z.string().optional(),
  caseId: z.string(),
  asset: z.enum(["BTC", "ETH", "USDT"]),
  network: z.enum(["bitcoin", "ethereum", "tron", "bsc"]),
  address: z.string().min(10).max(120),
  label: z.string().max(120).optional(),
  purpose: z.string().max(500).optional(),
  verificationStatus: z.enum(["client_reported", "documented", "verified"]).optional(),
  source: z.string().max(500).optional(),
});

export const saveCryptoAddress = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(addressInput)
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertStaff(actor);

    const network = NETWORKS[data.network];
    if (!network) throw Object.assign(new Error("Unknown network"), { status: 400 });
    if (network.asset !== data.asset) {
      throw Object.assign(new Error(`A ${data.asset} address cannot sit on ${network.label}`), { status: 400 });
    }
    const check = validateAddress(data.network, data.address);
    if (!check.ok) throw Object.assign(new Error(check.message), { status: 400 });

    const matter = await db.entities.Case.get(data.caseId).catch(() => null);
    if (!matter) throw Object.assign(new Error("Case not found"), { status: 404 });
    if (!canManageCase(actor, matter)) throw Object.assign(new Error("Forbidden"), { status: 403 });
    if (data.id) {
      const existing = await db.entities.CryptoAddress.get(data.id).catch(() => null);
      if (!existing || existing.case_id !== matter.id) {
        throw Object.assign(new Error("Forbidden"), { status: 403 });
      }
    }

    const payload = {
      case_id: matter.id,
      case_reference: matter.reference,
      client_email: normalizeEmail(matter.client_email),
      asset: data.asset,
      network: data.network,
      address: check.address,
      label: data.label || "",
      purpose: data.purpose || "",
      verification_status: data.verificationStatus || "client_reported",
      source: data.source || "",
      added_date: today(),
      updated_by: actor.email,
      is_demo: !!matter.is_demo,
    };

    const saved = data.id
      ? await db.entities.CryptoAddress.update(data.id, payload)
      : await db.entities.CryptoAddress.create(payload);

    await writeAudit(db, actor, {
      action: data.id ? "address.updated" : "address.added",
      entity_type: "CryptoAddress",
      entity_id: saved.id,
      detail: `${data.asset} · ${network.label} · ${check.address.slice(0, 12)}… (${payload.verification_status})`,
      case_id: matter.id,
      client_email: matter.client_email,
      is_demo: matter.is_demo,
    });
    return saved;
  });

export const listCryptoAddresses = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ caseId: z.string().optional(), clientEmail: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const query = {};
    if (data.caseId) query.case_id = data.caseId;
    if (data.clientEmail) query.client_email = normalizeEmail(data.clientEmail);
    const rows = sortNewest(await db.entities.CryptoAddress.filter(query));
    if (actor.isAdmin) return rows;
    if (actor.role === "agent") {
      const assigned = await db.entities.Case.filter({ agent_email: actor.email });
      const ids = new Set(assigned.map((record) => record.id));
      return rows.filter((row) => ids.has(row.case_id));
    }
    return rows.filter((row) => !row.is_demo && normalizeEmail(row.client_email) === actor.email);
  });

export const deleteCryptoAddress = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const record = await db.entities.CryptoAddress.get(data.id).catch(() => null);
    if (!record) return { ok: true };
    await db.entities.CryptoAddress.delete(data.id);
    await writeAudit(db, actor, {
      action: "address.removed",
      entity_type: "CryptoAddress",
      entity_id: data.id,
      detail: `${record.asset} address ${String(record.address).slice(0, 12)}… removed`,
      case_id: record.case_id,
      client_email: record.client_email,
      is_demo: record.is_demo,
    });
    return { ok: true };
  });

/* ------------------------------------------------------------- demo wallet */

const demoProfile = async (db) => {
  const profiles = await db.entities.ClientProfile.filter({ is_demo: true, role: "client" });
  return profiles[0] || null;
};

export const getDemoWallet = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const [rows, profile] = await Promise.all([db.entities.DemoBalance.filter({ is_demo: true }), demoProfile(db)]);
    return {
      balances: [...ASSETS, ...FIAT_CODES.map((code) => ({ code, decimals: 2 }))].map((asset) => {
        const row = rows.find((item) => item.asset === asset.code);
        return {
          id: row?.id || "",
          asset: asset.code,
          decimals: asset.decimals,
          quantity: row?.quantity || 0,
          original_usd: row?.original_usd || 0,
          updated_by: row?.updated_by || "",
          updated_date: row?.updated_date || "",
        };
      }),
      clientEmail: profile?.user_email || "",
    };
  });

/** Simulated adjustment. Writes a balance and a matching history entry. */
export const adjustDemoBalance = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      asset: z.enum(["BTC", "ETH", "USDT", "USD", "EUR", "GBP"]),
      action: z.enum(["add", "deduct", "set"]),
      mode: z.enum(["qty", "usd"]).optional(),
      amount: z.number().min(0).max(1_000_000_000),
      description: z.string().max(500).optional(),
      internalComment: z.string().max(2000).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);

    const fiatAsset = FIAT_CODES.includes(data.asset);
    const rates = fiatAsset ? await getFiatRates() : await loadRates();
    const quote = fiatAsset
      ? Object.fromEntries(FIAT_CODES.map((code) => [code.toLowerCase(), data.asset === code ? 1 : fiatRate(rates, data.asset, code)]))
      : priceOf(rates, data.asset);
    const usdPrice = Number(quote.usd) || 0;
    if (!fiatAsset && !(usdPrice > 0)) {
      throw Object.assign(
        new Error("The market price for this asset is unavailable, so the balance was not changed"),
        { status: 400 },
      );
    }

    const amount = Number(data.amount) || 0;
    if (data.action !== "set" && !(amount > 0)) {
      throw Object.assign(new Error("Enter an amount greater than zero"), { status: 400 });
    }
    const quantity = !fiatAsset && data.mode === "usd" ? round(amount / usdPrice, 8) : round(amount, fiatAsset ? 2 : 8);

    const rows = await db.entities.DemoBalance.filter({ asset: data.asset, is_demo: true });
    const current = Number(rows[0]?.quantity) || 0;
    const next = round(
      data.action === "add"
        ? current + quantity
        : data.action === "deduct"
          ? Math.max(0, current - quantity)
          : quantity,
      8,
    );

    const balance = {
      asset: data.asset,
      quantity: next,
      original_usd: usdPrice > 0 ? round(next * usdPrice, 2) : null,
      updated_by: actor.email,
      is_demo: true,
    };
    const saved = rows[0]
      ? await db.entities.DemoBalance.update(rows[0].id, balance)
      : await db.entities.DemoBalance.create(balance);

    const usd = usdPrice > 0 ? round(quantity * usdPrice, 2) : null;
    const entry = await db.entities.CryptoRecord.create({
      public_id: publicId(),
      case_id: DEMO_CASE_ID,
      case_reference: DEMO_REFERENCE,
      client_email: DEMO_OWNER,
      asset: data.asset,
      record_type: data.action === "set" ? "correction" : data.action === "deduct" ? "withdrawal" : "deposit",
      entry_source: "demo_simulation",
      quantity,
      original_usd: usd,
      original_eur: quote.eur > 0 ? round(quantity * quote.eur, 2) : null,
      original_gbp: quote.gbp > 0 ? round(quantity * quote.gbp, 2) : null,
      price_at_creation: usdPrice,
      price_source: rates.source || "Market data",
      description:
        data.description ||
        `Simulated ${data.action === "set" ? "correction of" : data.action === "deduct" ? "deduction of" : "addition of"} ${quantity} ${data.asset}`,
      internal_comment: data.internalComment || "",
      transaction_date: today(),
      verification_status: "client_reported",
      responsible_email: actor.email,
      is_demo: true,
    });

    await writeAudit(db, actor, {
      action: "demo.adjusted",
      entity_type: "DemoBalance",
      entity_id: saved.id,
      detail: `${data.asset} ${data.action} ${quantity} → ${next} (simulated)`,
      is_demo: true,
      previous_value: String(current), new_value: String(next), reason: data.description || "Demonstration adjustment",
    });

    return { balance: saved, record: entry, quantity: next };
  });

export const resetDemoWallet = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    await db.entities.DemoBalance.deleteMany({ is_demo: true });
    await writeAudit(db, actor, {
      action: "demo.wallet_reset",
      entity_type: "DemoBalance",
      detail: "Demonstration wallet balances reset",
      is_demo: true,
    });
    return { ok: true };
  });

/**
 * Points every demonstration record at the owner's own test address, creating
 * the demo client profile and the sample holdings when they are missing.
 */
export const reassignDemoData = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ email: z.string().email(), fullName: z.string().max(120).optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const email = normalizeEmail(data.email);

    const existing = await db.entities.ClientProfile.filter({ user_email: email });
    let profile = existing[0] || null;
    if (profile && (!profile.is_demo || profile.role !== "client")) {
      throw Object.assign(new Error("Use a dedicated demonstration client"), { status: 400 });
    }
    if (!profile) {
      profile = await db.entities.ClientProfile.create({
        user_email: email, full_name: data.fullName || "", role: "client",
        status: "active", locale: "en", preferred_currency: "USD", is_demo: true,
      });
    }

    await Promise.all([
      db.entities.Case.updateMany({ is_demo: true }, { $set: { client_email: email } }),
      db.entities.CryptoRecord.updateMany({ is_demo: true, case_id: { $ne: DEMO_CASE_ID } }, { $set: { client_email: email } }),

      db.entities.DocumentRecord.updateMany({ is_demo: true }, { $set: { client_email: email } }),
      db.entities.Message.updateMany({ is_demo: true }, { $set: { client_email: email } }),
      db.entities.Notification.updateMany({ is_demo: true }, { $set: { user_email: email } }),
      db.entities.AuditLog.updateMany({ is_demo: true }, { $set: { client_email: email } }),
    ]);

    const matters = await db.entities.Case.filter({ client_email: email, is_demo: true });
    const matter = matters[0] || null;
    const rates = await loadRates();

    let seededRecords = 0;
    if (matter) {
      const records = await db.entities.CryptoRecord.filter({ client_email: email, is_demo: true });
      if (!records.length) {
        const samples = [
          { asset: "BTC", quantity: 0.1, description: "Bitcoin holding reported in the client's exchange statement", comment: "Demo sample. Statement on file, page 4." },
          { asset: "ETH", quantity: 0.7, description: "Ethereum balance transferred from the platform wallet", comment: "Demo sample. Traced two hops to the deposit address." },
          { asset: "USDT", quantity: 500, description: "Tether (TRC-20) transfer reported by the client", comment: "Demo sample. Awaiting the exchange export." },
        ];
        const rows = samples.map((sample, index) => {
          const quote = priceOf(rates, sample.asset);
          const usd = sample.quantity * (Number(quote.usd) || 0);
          return {
            public_id: publicId(),
            case_id: matter.id,
            case_reference: matter.reference,
            client_email: email,
            asset: sample.asset,
            record_type: "deposit",
            entry_source: "administrator",
            quantity: sample.quantity,
            original_usd: usd,
            original_eur: quote.usd ? usd * (quote.eur / quote.usd) : 0,
            original_gbp: quote.usd ? usd * (quote.gbp / quote.usd) : 0,
            price_at_creation: Number(quote.usd) || 0,
            price_source: rates.source || "Market data",
            description: sample.description,
            internal_comment: sample.comment,
            transaction_date: today(),
            tx_hash: "",
            evidence_source: index === 0 ? "Exchange statement, page 4 (demo)" : "",
            verification_status: index === 0 ? "documented" : "client_reported",
            notes: "Demonstration record. Not a real client matter.",
            responsible_email: actor.email,
            is_demo: true,
          };
        });
        const created = await db.entities.CryptoRecord.bulkCreate(rows);
        seededRecords = created.length;
      }


    }

    const balances = await db.entities.DemoBalance.filter({ is_demo: true });
    if (!balances.length) {
      await db.entities.DemoBalance.bulkCreate(
        ASSET_CODES.map((asset) => ({
          asset,
          quantity: DEMO_SEED[asset],
          original_usd: DEMO_SEED[asset] * (Number(priceOf(rates, asset).usd) || 0),
          updated_by: actor.email,
          is_demo: true,
        })),
      );
    }

    await writeAudit(db, actor, {
      action: "demo.reassigned",
      entity_type: "ClientProfile",
      entity_id: profile.id,
      detail: `Demonstration data assigned to ${email}`,
      client_email: email,
      is_demo: true,
    });

    return { email, profileId: profile.id, seededRecords, cases: matters.length };
  });

/**
 * The one place a plan is built: the preview and the save share it, so the
 * statement the desk approves is the statement that is stored.
 */
const resolvePlan = async ({ asset, lostAmount, targetAmount, from, to, trades }) => {
  const lost = round(Number(lostAmount) || 0, 2);
  if (!(lost > 0)) throw Object.assign(new Error("Enter the starting balance"), { status: 400 });
  const target = round(Number(targetAmount) || 0, 2);
  if (!(target > lost)) {
    throw Object.assign(new Error("The target balance must be above the starting balance"), { status: 400 });
  }
  if (!from || !to) throw Object.assign(new Error("Choose the period"), { status: 400 });
  if (from > to) throw Object.assign(new Error("The period must run from an earlier to a later date"), { status: 400 });
  if (to > new Date().toISOString().slice(0, 10)) {
    throw Object.assign(new Error("The period must be in the past"), { status: 400 });
  }

  // The activity follows this asset's own price movement over the chosen
  // period. No price is invented: without market data nothing is generated.
  const prices = await loadPriceSeries(asset, from, to);
  if (prices.length < 3) {
    throw Object.assign(
      new Error(`Historical prices for ${asset} are unavailable for this period. Try a shorter period.`),
      { status: 400 },
    );
  }

  const plan = buildTradesFromPrices({ start: lost, target, prices, maxTrades: trades || 20 });
  if (!plan) {
    throw Object.assign(
      new Error(`The price of ${asset} did not rise during this period, so no profit can be documented`),
      { status: 400 },
    );
  }
  return { plan, lost, target, from, to };
};

/**
 * The statement for a starting balance, a target and a period, built without
 * writing anything. The record is saved only once the desk confirms it.
 */
export const previewTradingPlan = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      asset: z.string().min(2).max(12),
      lostAmount: z.number().min(0).max(1_000_000_000),
      targetAmount: z.number().min(0).max(1_000_000_000),
      from: z.string().min(4).max(40),
      to: z.string().min(4).max(40),
      trades: z.number().int().min(1).max(30).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { actor } = await actorFor(context);
    assertStaff(actor);
    const { plan, lost, target, from, to } = await resolvePlan(data);
    return {
      asset: data.asset,
      lost,
      target,
      from,
      to,
      rows: plan.rows,
      profit: plan.profit,
      endValue: plan.endValue,
      capped: plan.capped,
      position: plan.position,
      basis: plan.basis,
      trades: plan.trades,
    };
  });

/**
 * Builds the trading activity behind a record's target amount and stores it on
 * the record. The amount the client lost stays editable at the same time.
 */
export const generateTradingHistory = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      lostAmount: z.number().min(0).max(1_000_000_000).optional(),
      targetAmount: z.number().min(0).max(1_000_000_000),
      from: z.string().optional(),
      to: z.string().optional(),
      trades: z.number().int().min(1).max(30).optional(),
      // Set once the desk accepts the highest balance the period can reach.
      confirm: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertStaff(actor);

    const record = await db.entities.CryptoRecord.get(data.id).catch(() => null);
    if (!record) throw Object.assign(new Error("Record not found"), { status: 404 });
    const matter = record.case_id ? await db.entities.Case.get(record.case_id).catch(() => null) : null;
    if (!matter || !canManageCase(actor, matter)) throw Object.assign(new Error("Forbidden"), { status: 403 });

    if (!record.is_demo || !matter.is_demo) {
      throw Object.assign(new Error("Generated scenarios can be saved only on demonstration cases"), { status: 400 });
    }

    const { plan, lost, target, from, to } = await resolvePlan({
      asset: record.asset,
      lostAmount: data.lostAmount ?? record.lost_amount,
      targetAmount: data.targetAmount,
      from: data.from || record.transaction_date,
      to: data.to || record.transaction_end_date,
      trades: data.trades,
    });

    // Out of reach even at full leverage: the desk is shown the highest balance
    // the period allows and confirms it before anything is stored.
    if (plan.capped && !data.confirm) {
      return {
        needsConfirmation: true,
        recordId: record.id,
        proposal: {
          rows: plan.rows,
          profit: plan.profit,
          endValue: plan.endValue,
          target: plan.target,
          position: plan.position,
          basis: plan.basis,
          lost,
          from,
          to,
        },
      };
    }

    // A confirmed plan is stored with the balance it actually reaches, so the
    // statement and the record always agree.
    const finalTarget = plan.capped ? plan.endValue : target;

    const saved = await db.entities.CryptoRecord.update(record.id, {
      lost_amount: lost,
      target_amount: finalTarget,
      trading_history: plan.rows,
      trading_history_simulated: true,
      transaction_date: from,
      transaction_end_date: to,
    });

    await writeAudit(db, actor, {
      action: "crypto.history",
      entity_type: "CryptoRecord",
      entity_id: saved.id,
      detail: `${saved.public_id || saved.id} · trading history for a ${finalTarget} USD target`,
      case_id: saved.case_id,
      client_email: saved.client_email,
      is_demo: saved.is_demo,
    });

    return {
      needsConfirmation: false,
      record: saved,
      profit: plan.profit,
      endValue: plan.endValue,
      capped: plan.capped,
      basis: plan.basis,
      position: plan.position,
    };
  });

export const publishIllustrativeScenario = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(100),
    lostAmount: z.number().positive().max(1_000_000_000),
    targetAmount: z.number().positive().max(1_000_000_000),
    from: z.string().min(4).max(40),
    to: z.string().min(4).max(40),
    trades: z.number().int().min(1).max(30).optional(),
  }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const record = await db.entities.CryptoRecord.get(data.id);
    if (!record || record.is_demo) throw Object.assign(new Error("Record not found"), { status: 404 });
    const matter = await db.entities.Case.get(record.case_id);
    if (!matter || matter.is_demo || normalizeEmail(matter.client_email) !== normalizeEmail(record.client_email)) {
      throw Object.assign(new Error("Case not found"), { status: 404 });
    }
    const corrections = await db.entities.CryptoRecord.filter({ case_id: matter.id, supersedes: record.id });
    if (corrections.length) throw Object.assign(new Error("Open the current record to publish a scenario"), { status: 409 });

    const { plan, from, to } = await resolvePlan({ ...data, asset: record.asset });
    const scenario = { asset: record.asset, from, to, rows: plan.rows, caseReference: matter.reference || "" };
    const saved = await db.entities.CryptoRecord.update(record.id, { illustrative_scenario: scenario });
    await writeAudit(db, actor, {
      action: "crypto.scenario_published",
      entity_type: "CryptoRecord",
      entity_id: record.id,
      case_id: matter.id,
      client_email: record.client_email,
      client_visible: false,
      detail: "Illustrative scenario published",
    });
    return { record: saved };
  });

export { DEMO_CASE_ID, DEMO_REFERENCE, RECORD_SIGN };