import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  assertAdmin,
  assertStaff,
  canManageCase,
  normalizeEmail,
  pushNotification,
  resolveActor,
  sortNewest,
  writeAudit,
} from "@/lib/dash-authz";
import {
  ASSET_CODES,
  NETWORKS,
  RECORD_SIGN,
  buildAssetRows,
  quantitiesFromRecords,
  round,
  validateAddress,
} from "@/lib/crypto-assets";
import { loadRates } from "@/lib/market-rates.server";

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
  const base44 = context.getBase44();
  return { base44, db: base44.asServiceRole, actor: await resolveActor(base44, context.user) };
};

// Prices come from the server-only market module: CoinGecko, then Coinbase and
// Kraken as fallbacks, cached for 60 seconds with a stale-quote fallback.
export const getMarketRates = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ force: z.boolean().optional() }))
  .handler(({ data }) => loadRates({ force: !!data?.force }));

const priceOf = (rates, code) => (rates?.assets || []).find((item) => item.code === code) || { usd: 0, eur: 0, gbp: 0 };
const publicId = () => `CR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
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

    const research = records.filter((record) => record.case_id !== DEMO_CASE_ID);
    const currency = data.currency || actor.profile?.preferred_currency || "USD";
    const holdings = quantitiesFromRecords(research);
    const portfolio = buildAssetRows(holdings, rates, currency);

    return {
      currency,
      email,
      portfolio,
      rates: { source: rates.source, fetchedAt: rates.fetchedAt, stale: !!rates.stale },
      recent: sortNewest(research).slice(0, 5),
      addresses: sortNewest(addresses),
      recordCount: research.length,
      isDemo: research.some((record) => record.is_demo),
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
  caseId: z.string(),
  asset: z.enum(["BTC", "ETH", "USDT"]),
  quantity: z.number().min(0).max(1_000_000_000),
  recordType: z.enum(["deposit", "withdrawal", "transfer", "adjustment", "correction", "research"]).optional(),
  description: z.string().max(1000).optional(),
  internalComment: z.string().max(4000).optional(),
  transactionDate: z.string().max(40).optional(),
  txHash: z.string().max(300).optional(),
  evidenceSource: z.string().max(500).optional(),
  verificationStatus: z.enum(["client_reported", "documented", "verified", "confirmed_recovery"]),
  notes: z.string().max(4000).optional(),
  supersedes: z.string().optional(),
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

    const matter = await db.entities.Case.get(data.caseId).catch(() => null);
    if (!matter) throw Object.assign(new Error("Case not found"), { status: 404 });
    if (!canManageCase(actor, matter)) throw Object.assign(new Error("Forbidden"), { status: 403 });

    const verified = ["verified", "confirmed_recovery"].includes(data.verificationStatus);
    if (verified && !String(data.evidenceSource || "").trim()) {
      throw Object.assign(new Error("Supporting evidence is required before a record can be marked verified"), { status: 400 });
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

    const payload = {
      public_id: publicId(),
      case_id: matter.id,
      case_reference: matter.reference,
      client_email: normalizeEmail(matter.client_email),
      asset: data.asset,
      record_type: data.recordType || "research",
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
      tx_hash: data.txHash || "",
      evidence_source: data.evidenceSource || "",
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
      if (verified && !String(evidence || "").trim()) {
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
    return sortNewest(rows.filter((row) => normalizeEmail(row.client_email) === actor.email));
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
      rows = rows.filter((row) => row.case_id !== DEMO_CASE_ID && normalizeEmail(row.client_email) === actor.email);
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
      items: ordered.slice((page - 1) * pageSize, page * pageSize),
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
    return normalizeEmail(record.client_email) === actor.email ? record : null;
  });

export const deleteCryptoRecord = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);
    const record = await db.entities.CryptoRecord.get(data.id).catch(() => null);
    if (!record) return { ok: true };
    await db.entities.CryptoRecord.delete(data.id);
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
    return rows.filter((row) => normalizeEmail(row.client_email) === actor.email);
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
      balances: ASSETS.map((asset) => {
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
      asset: z.enum(["BTC", "ETH", "USDT"]),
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

    const rates = await loadRates();
    const quote = priceOf(rates, data.asset);
    const usdPrice = Number(quote.usd) || 0;
    if (!(usdPrice > 0)) {
      throw Object.assign(
        new Error("The market price for this asset is unavailable, so the balance was not changed"),
        { status: 400 },
      );
    }

    const amount = Number(data.amount) || 0;
    if (!(amount > 0)) {
      throw Object.assign(new Error("Enter an amount greater than zero"), { status: 400 });
    }
    const quantity = data.mode === "usd" ? round(amount / usdPrice, 8) : round(amount, 8);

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
      original_usd: round(next * usdPrice, 2),
      updated_by: actor.email,
      is_demo: true,
    };
    const saved = rows[0]
      ? await db.entities.DemoBalance.update(rows[0].id, balance)
      : await db.entities.DemoBalance.create(balance);

    const usd = round(quantity * usdPrice, 2);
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
      original_eur: round(usdPrice ? usd * (quote.eur / usdPrice) : 0, 2),
      original_gbp: round(usdPrice ? usd * (quote.gbp / usdPrice) : 0, 2),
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
    if (!profile) {
      profile = await db.entities.ClientProfile.create({
        user_email: email,
        full_name: data.fullName || "",
        role: "client",
        status: "active",
        locale: "en",
        preferred_currency: "USD",
        is_demo: true,
      });
    }

    await Promise.all([
      db.entities.Case.updateMany({ is_demo: true }, { $set: { client_email: email } }),
      db.entities.CryptoRecord.updateMany({ is_demo: true, case_id: { $ne: DEMO_CASE_ID } }, { $set: { client_email: email } }),
      db.entities.CryptoAddress.updateMany({ is_demo: true }, { $set: { client_email: email } }),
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

      const addresses = await db.entities.CryptoAddress.filter({ client_email: email });
      if (!addresses.length) {
        await db.entities.CryptoAddress.bulkCreate([
          {
            case_id: matter.id,
            case_reference: matter.reference,
            client_email: email,
            asset: "BTC",
            network: "bitcoin",
            address: "1BitcoinEaterAddressDontSendf59kuE",
            label: "Demo placeholder — burn address",
            purpose: "Format demonstration only. Not a payable or client-owned wallet.",
            verification_status: "client_reported",
            source: "Demonstration data",
            added_date: today(),
            updated_by: actor.email,
            is_demo: true,
          },
          {
            case_id: matter.id,
            case_reference: matter.reference,
            client_email: email,
            asset: "ETH",
            network: "ethereum",
            address: "0x000000000000000000000000000000000000dEaD",
            label: "Demo placeholder — burn address",
            purpose: "Format demonstration only. Not a payable or client-owned wallet.",
            verification_status: "client_reported",
            source: "Demonstration data",
            added_date: today(),
            updated_by: actor.email,
            is_demo: true,
          },
          {
            case_id: matter.id,
            case_reference: matter.reference,
            client_email: email,
            asset: "USDT",
            network: "tron",
            address: "T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb",
            label: "Demo placeholder — burn address",
            purpose: "Format demonstration only. Not a payable or client-owned wallet.",
            verification_status: "client_reported",
            source: "Demonstration data",
            added_date: today(),
            updated_by: actor.email,
            is_demo: true,
          },
        ]);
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

export { DEMO_CASE_ID, DEMO_REFERENCE, RECORD_SIGN };