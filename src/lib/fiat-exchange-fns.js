import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { decimalsFor, priceIn, documentedHoldings, round } from "@/lib/crypto-assets";
import { assertAccountActive } from "@/lib/dash-authz";
import { loadRates } from "@/lib/market-rates.server";

const ASSET = z.enum(["BTC", "ETH", "USDT"]);
const CURRENCY = z.enum(["USD", "EUR", "GBP"]);
const newReference = () => `FX-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

/**
 * The crypto-friendly bank accounts the desk has opened for this client, which
 * are the only places a fiat exchange can be credited to.
 */
export const listFiatBanks = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ clientEmail: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const service = context.getServices().data;
    const email = ["admin", "super_admin"].includes(context.user.role) && data.clientEmail ? data.clientEmail : context.user.email;
    const page = await service.entities.BankAccountRequest.filter({ client_email: email }, { limit: 100 });
    const items = page.items
      .filter((row) => row.status === "approved" && row.bank_name)
      .map((row) => ({
        id: row.id,
        bank_name: row.bank_name,
        account_holder: row.account_holder || "",
        account: row.iban || row.account_number || "",
        currency: row.currency || "USD",
        reference: row.reference || "",
      }));
    return { items };
  });

/** The fiat exchanges this client has asked for, newest first. */
export const listFiatExchangeRequests = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ clientEmail: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const service = context.getServices().data;
    const email = ["admin", "super_admin"].includes(context.user.role) && data.clientEmail ? data.clientEmail : context.user.email;
    const rows = await service.entities.FiatExchangeRequest.filter({ client_email: email });
    const items = rows.sort((a, b) => String(b.created_date || "").localeCompare(String(a.created_date || "")));
    return { items };
  });

/**
 * A client turns crypto into fiat on one of their bank accounts. The quantity is
 * checked against the wallet it leaves, and the rate and the fiat amount are
 * calculated on the server from the live market quote, never from the browser.
 */
export const createFiatExchangeRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      fromAsset: ASSET,
      fromAccount: z.string().min(1).max(120),
      fromAmount: z.number().positive().max(1_000_000_000),
      currency: CURRENCY,
      bankRequestId: z.string().min(1).max(120),
      note: z.string().max(300).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getServices().data;
    const caller = context.user;
    await assertAccountActive(service, caller.email);
    if (caller.is_demo) throw new Error("This action is unavailable for demonstration accounts.");

    const [profile, records, requests, bank] = await Promise.all([
      service.entities.ClientProfile
        .filter({ user_email: caller.email }, { limit: 1 })
        .then((page) => page.items[0] || null)
        .catch(() => null),
      service.entities.CryptoRecord
        .filter({ client_email: caller.email }, { limit: 500 })
        .then((page) => page.items)
        .catch(() => []),
      service.entities.AccountRequest
        .filter({ client_email: caller.email }, { limit: 300 })
        .then((page) => page.items)
        .catch(() => []),
      service.entities.BankAccountRequest.get(data.bankRequestId).catch(() => null),
    ]);

    if (!bank || bank.client_email !== caller.email || bank.status !== "approved" || !bank.bank_name) {
      throw new Error("Choose one of your crypto-friendly bank accounts.");
    }

    const held = documentedHoldings(records)
      .find((row) => row.asset === data.fromAsset)?.quantity || 0;
    const splitFromMain = requests
      .filter(
        (row) =>
          row.purpose === "split" &&
          row.status !== "declined" &&
          row.asset === data.fromAsset &&
          (!row.source_account || row.source_account === "Main account"),
      )
      .reduce((sum, row) => sum + (Number(row.amount) || 0), 0);

    let available = Math.max(0, held - splitFromMain);
    if (data.fromAccount !== "Main account") {
      const account = requests.find(
        (row) => !row.is_demo && row.label === data.fromAccount && row.asset === data.fromAsset && row.status === "active",
      );
      if (!account) throw new Error("Choose one of your accounts.");
      available = Number(account.amount) || 0;
    }
    if (!(available > 0)) throw new Error("That wallet holds no balance to exchange.");
    if (data.fromAmount > available + 1e-9) throw new Error("The amount is more than the available balance.");

    const rates = await loadRates();
    const quote = (rates.assets || []).find((asset) => asset.code === data.fromAsset) || {};
    const rate = priceIn(quote, data.currency);
    if (!(rate > 0)) throw new Error("No market price is available right now.");

    const fiatAmount = round(data.fromAmount * rate, 2);
    const clientName = profile?.full_name || caller.full_name || caller.email;
    const bankAccount = bank.iban || bank.account_number || "";

    const record = await service.entities.FiatExchangeRequest.create({
      client_email: caller.email,
      client_name: clientName,
      from_asset: data.fromAsset,
      from_account: data.fromAccount,
      from_amount: data.fromAmount,
      currency: data.currency,
      fiat_amount: fiatAmount,
      rate,
      bank_request_id: bank.id,
      bank_name: bank.bank_name,
      bank_account: bankAccount,
      note: data.note || "",
      status: "requested",
      reference: newReference(),
    });

    await service.entities.AuditLog.create({
      actor_email: caller.email,
      actor_role: caller.role || "user",
      action: "fiat_exchange.requested",
      entity_type: "FiatExchangeRequest",
      entity_id: record.id,
      client_email: caller.email,
      detail: `Fiat exchange requested: ${data.fromAmount} ${data.fromAsset} from ${data.fromAccount} into ${fiatAmount} ${data.currency} at ${bank.bank_name}`,
    }).catch(() => null);

    return record;
  });