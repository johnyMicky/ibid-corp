import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { decimalsFor, priceIn, round } from "@/lib/crypto-assets";
import { cryptoBalances } from "@/lib/banking";
import { assertAccountActive } from "@/lib/dash-authz";
import { loadRates } from "@/lib/market-rates.server";

const ASSET = z.enum(["BTC", "ETH", "USDT"]);
const newReference = () => `EX-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

export const listExchangeRequests = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ clientEmail: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const service = context.getServices().data;
    const email = ["admin", "super_admin"].includes(context.user.role) && data.clientEmail ? data.clientEmail : context.user.email;
    const rows = await service.entities.ExchangeRequest.filter({ client_email: email });
    const items = rows.sort((a, b) => String(b.created_date || "").localeCompare(String(a.created_date || "")));
    return { items };
  });

/**
 * A client exchanges confirmed crypto for another asset. The quantity is checked
 * against the confirmed balance, and the rate is calculated on the server from
 * the live market quote. The request waits for an administrator.
 */
export const createExchangeRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      fromAsset: ASSET,
      fromAccount: z.string().min(1).max(120),
      fromAmount: z.number().positive().max(1_000_000_000),
      toAsset: ASSET,
      toAccount: z.string().min(1).max(120),
      note: z.string().max(300).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    if (data.fromAsset === data.toAsset) throw new Error("Choose two different cryptocurrencies.");

    const service = context.getServices().data;
    const caller = context.user;
    await assertAccountActive(service, caller.email);
    if (caller.is_demo) throw new Error("This action is unavailable for demonstration accounts.");

    const [profile, records, requests] = await Promise.all([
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
    ]);

    const confirmed = cryptoBalances(records, [], "USD").find((row) => row.code === data.fromAsset)?.confirmedQuantity || 0;
    const committed = requests
      .filter(
        (row) =>
          row.status !== "declined" &&
          (row.purpose === "split" || row.purpose === "withdraw" || row.purpose === "exchange") &&
          row.asset === data.fromAsset &&
          (!row.source_account || row.source_account === "Main account"),
      )
      .reduce((sum, row) => sum + (Number(row.amount) || 0), 0);

    let available = Math.max(0, confirmed - committed);
    if (data.fromAccount !== "Main account") {
      const account = requests.find(
        (row) => !row.is_demo && row.label === data.fromAccount && row.asset === data.fromAsset && row.status === "active",
      );
      if (!account) throw new Error("Choose one of your accounts.");
      available = Number(account.amount) || 0;
    }
    if (!(available > 0)) throw new Error("That wallet holds no confirmed balance to exchange.");
    if (data.fromAmount > available + 1e-9) throw new Error("The amount is more than the confirmed balance.");

    const rates = await loadRates();
    const currency = profile?.preferred_currency || "USD";
    const quote = (code) => (rates.assets || []).find((asset) => asset.code === code) || {};
    const priceFrom = priceIn(quote(data.fromAsset), currency);
    const priceTo = priceIn(quote(data.toAsset), currency);
    if (!(priceFrom > 0) || !(priceTo > 0)) throw new Error("No market price is available right now.");

    const rate = priceFrom / priceTo;
    const toAmount = round(data.fromAmount * rate, decimalsFor(data.toAsset));
    const clientName = profile?.full_name || caller.full_name || caller.email;

    const record = await service.entities.ExchangeRequest.create({
      client_email: caller.email,
      client_name: clientName,
      from_asset: data.fromAsset,
      from_account: data.fromAccount,
      from_amount: data.fromAmount,
      to_asset: data.toAsset,
      to_account: data.toAccount,
      to_amount: toAmount,
      rate,
      value: round(data.fromAmount * priceFrom, 2),
      currency,
      note: data.note || "",
      status: "pending",
      review_comment: "",
      reference: newReference(),
    });

    await service.entities.AuditLog.create({
      actor_email: caller.email,
      actor_role: caller.role || "user",
      action: "exchange.requested",
      entity_type: "ExchangeRequest",
      entity_id: record.id,
      client_email: caller.email,
      detail: `Exchange requested: ${data.fromAmount} ${data.fromAsset} from ${data.fromAccount} into ${toAmount} ${data.toAsset} (${data.toAccount})`,
    }).catch(() => null);

    return record;
  });
