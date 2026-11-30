import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertAdmin, normalizeEmail, resolveActor, sortNewest, writeAudit } from "@/lib/dash-authz";
import { NETWORKS, validateAddress } from "@/lib/crypto-assets";

// Personal wallets belong to a client profile, never to a case. A client only
// ever receives their own confirmed addresses; unverified entries stay staff-side.

const actorFor = async (context) => {
  const base44 = context.getBase44();
  return { db: base44.asServiceRole, actor: await resolveActor(base44, context.user) };
};

const today = () => new Date().toISOString().slice(0, 10);
const fail = (message, status = 400) => Object.assign(new Error(message), { status });

export const listPersonalWallets = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ clientEmail: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);

    if (actor.isAdmin) {
      const query = data.clientEmail ? { client_email: normalizeEmail(data.clientEmail) } : {};
      const rows = sortNewest(await db.entities.PersonalWalletAddress.filter(query));
      const live = rows.filter((row) => !row.archived);
      return {
        items: rows,
        pendingCount: live.filter((row) => row.ownership_status !== "verified").length,
        verifiedCount: live.filter((row) => row.ownership_status === "verified").length,
      };
    }

    const rows = await db.entities.PersonalWalletAddress.filter({ client_email: actor.email });
    const live = rows.filter((row) => !row.archived);
    const pending = live.filter((row) => row.ownership_status !== "verified");
    return {
      items: sortNewest(live.filter((row) => row.ownership_status === "verified")),
      pending: sortNewest(pending),
      pendingCount: pending.length,
      verifiedCount: 0,
    };
  });

const walletInput = z.object({
  id: z.string().optional(),
  clientEmail: z.string().min(3).max(200),
  asset: z.enum(["BTC", "ETH", "USDT"]),
  network: z.enum(["bitcoin", "ethereum", "tron", "bsc"]),
  address: z.string().min(10).max(120),
  label: z.string().max(120).optional(),
  evidence: z.string().max(1000).optional(),
  ownershipStatus: z.enum(["unverified", "pending", "verified"]),
});

export const savePersonalWallet = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(walletInput)
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);

    const network = NETWORKS[data.network];
    if (!network) throw fail("Unknown network");
    if (network.asset !== data.asset) {
      throw fail(`A ${data.asset} wallet cannot sit on ${network.label}`);
    }

    const check = validateAddress(data.network, data.address);
    if (!check.ok) throw fail(check.message);

    const email = normalizeEmail(data.clientEmail);
    const profiles = await db.entities.ClientProfile.filter({ user_email: email });
    const profile = profiles[0];
    if (!profile) throw fail("Client profile not found", 404);

    const evidence = String(data.evidence || "").trim();
    if (data.ownershipStatus === "verified") {
      if (profile.is_demo) throw fail("A demonstration account cannot hold a verified personal wallet");
      if (!evidence) throw fail("Record the ownership evidence before confirming the wallet");
    }

    const existing = data.id ? await db.entities.PersonalWalletAddress.get(data.id).catch(() => null) : null;
    if (data.id && !existing) throw fail("Address not found", 404);

    const duplicates = await db.entities.PersonalWalletAddress.filter({
      client_email: email,
      network: data.network,
      address: check.address,
    });
    if (duplicates.some((row) => row.id !== data.id && !row.archived)) {
      throw fail("This address is already recorded for the client");
    }

    const verified = data.ownershipStatus === "verified";
    const payload = {
      client_email: email,
      client_name: profile.full_name || email,
      asset: data.asset,
      network: data.network,
      address: check.address,
      label: data.label || "",
      evidence,
      ownership_status: data.ownershipStatus,
      added_date: existing?.added_date || today(),
      verified_by: verified ? actor.email : "",
      verified_at: verified ? existing?.ownership_status === "verified" ? existing.verified_at || new Date().toISOString() : new Date().toISOString() : "",
      updated_by: actor.email,
      archived: existing?.archived || false,
      is_demo: !!profile.is_demo,
    };

    const saved = data.id
      ? await db.entities.PersonalWalletAddress.update(data.id, payload)
      : await db.entities.PersonalWalletAddress.create(payload);

    await writeAudit(db, actor, {
      action: data.id ? "wallet_address.updated" : "wallet_address.added",
      entity_type: "PersonalWalletAddress",
      entity_id: saved.id,
      detail: `${data.asset} · ${network.label} · ${check.address.slice(0, 12)}… (${data.ownershipStatus})`,
      client_email: email,
      is_demo: !!profile.is_demo,
    });

    return saved;
  });

export const setPersonalWalletArchived = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), archived: z.boolean() }))
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    assertAdmin(actor);

    const record = await db.entities.PersonalWalletAddress.get(data.id).catch(() => null);
    if (!record) return { ok: true };

    const saved = await db.entities.PersonalWalletAddress.update(data.id, {
      archived: data.archived,
      updated_by: actor.email,
    });

    await writeAudit(db, actor, {
      action: data.archived ? "wallet_address.archived" : "wallet_address.restored",
      entity_type: "PersonalWalletAddress",
      entity_id: data.id,
      detail: `${record.asset} wallet ${String(record.address).slice(0, 12)}… ${data.archived ? "archived" : "restored"}`,
      client_email: record.client_email,
      is_demo: record.is_demo,
    });

    return saved;
  });