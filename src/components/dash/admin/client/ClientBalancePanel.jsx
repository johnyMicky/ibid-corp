import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { setAccountRequestEnabled, updateClient } from "@/lib/admin-fns";
import { tokenAmount } from "@/lib/crypto-assets";
import { CoinBalanceStrip } from "@/components/dash/banking/CoinBalanceStrip";
import { cryptoDecimals } from "@/lib/crypto-catalog";
import { useI18n } from "@/lib/i18n";
import { AssetIcon } from "@/components/dash/crypto/AssetIcon";
import { AccountStatusBadge } from "@/components/dash/banking/AccountStatusBadge";
import { Card, CardHeader, Field, Select, btn } from "@/components/dash/primitives";
import { cn } from "@/lib/utils";

// The wallets the desk opens for a client; deposits and withdrawals are movements.
const WALLET_PURPOSES = ["split", "deposit"];

const REQUEST_TONE = {
  requested: "border-amber-200 bg-amber-50 text-amber-700",
  declined: "border-red-200 bg-red-50 text-red-700",
};

/**
 * The desk side of the IBID-CORP account: the crypto the client holds with the
 * status of the main account, then every additional wallet the client asked for,
 * each with the switch that gives the client the option or takes it away.
 */
export function ClientBalancePanel({ balances, requests = [], onChanged, clientId, mainAccountStatus = "suspended" }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const update = useServerFn(updateClient);
  const statusChange = useMutation({
    mutationFn: (status) => update({ data: { id: clientId, main_account_status: status } }),
    onSuccess: async () => {
      await Promise.all(["client", "client-preview", "accounts"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })));
      toast.success(t("ac.mainAccountStatusSaved"));
    },
    onError: (error) => toast.error(error?.message || t("dash.errorGeneric")),
  });
  const toggle = useServerFn(setAccountRequestEnabled);

  const save = useMutation({
    mutationFn: (payload) => toggle({ data: payload }),
    onSuccess: (saved) => {
      onChanged?.();
      toast.success(t(saved?.client_enabled === false ? "ac.walletDisabled" : "ac.walletEnabled"));
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const wallets = requests.filter((row) => WALLET_PURPOSES.includes(row.purpose));

  return (
    <Card>
      <CardHeader title={t("ac.balanceTitle")} subtitle={t("ac.balanceSub")} />

      {clientId && (
        <div className="px-5 py-3">
          <Field label={t("ac.mainAccountStatus")}>
            <Select className="max-w-xs" value={statusChange.isPending ? statusChange.variables : mainAccountStatus}
              disabled={statusChange.isPending} onChange={(event) => statusChange.mutate(event.target.value)}>
              {["active", "frozen", "blocked", "suspended"].map((status) => (
                <option key={status} value={status}>{t(`ac.acc_${status}`)}</option>
              ))}
            </Select>
          </Field>
        </div>
      )}
      <CoinBalanceStrip groups={balances.coinGroups} totals={balances.totals} currency={balances.currency} fx={balances.fx} />

      <div className="border-t border-dash-line">
        <div className="px-5 py-3">
          <p className="text-[11.5px] font-semibold text-navy">{t("ac.additionalTitle")}</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-navy/45">{t("ac.additionalSub")}</p>
        </div>

        {!wallets.length ? (
          <p className="border-t border-dash-line px-5 py-4 text-[11.5px] text-navy/45">
            {t("ac.additionalEmpty")}
          </p>
        ) : (
          <ul className="divide-y divide-dash-line border-t border-dash-line">
            {wallets.map((row) => {
              const enabled = row.client_enabled !== false;
              return (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <AssetIcon asset={row.asset} size={18} />
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-medium text-navy">{row.label}</p>
                      <p className="truncate text-[10px] text-navy/45">
                        {row.reference || "—"}
                        {Number(row.amount) > 0
                          ? ` · ${tokenAmount(row.amount, cryptoDecimals(row.asset))} ${row.asset || ""}`
                          : row.asset
                            ? ` · ${row.asset}`
                            : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!enabled ? (
                      <span className="inline-flex items-center rounded-[2px] border border-slate-200 bg-slate-50 px-1.5 py-[2px] text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-600">
                        {t("ac.disabledLabel")}
                      </span>
                    ) : row.status === "active" ? (
                      <AccountStatusBadge status={row.account_status || "active"} />
                    ) : (
                      <span
                        className={cn(
                          "inline-flex items-center rounded-[2px] border px-1.5 py-[2px] text-[9px] font-semibold uppercase tracking-[0.1em]",
                          REQUEST_TONE[row.status] || REQUEST_TONE.requested,
                        )}
                      >
                        {t(`ac.status_${row.status || "requested"}`)}
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={save.isPending}
                      onClick={() => save.mutate({ id: row.id, enabled: !enabled })}
                      className={enabled ? btn.small : `${btn.ghost} h-8`}
                    >
                      {enabled ? t("ac.disable") : t("ac.enable")}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}