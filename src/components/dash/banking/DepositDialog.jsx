import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDownLeft, Check, Lock } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner, btn } from "@/components/dash/primitives";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { requestDeposit } from "@/lib/account-fns";
import { listLinkedAccounts } from "@/lib/link-fns";
import { fiat, tokenAmount } from "@/lib/crypto-assets";
import { cryptoDecimals } from "@/lib/crypto-catalog";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Depositing into an account: the client picks one of their linked crypto
 * wallets holding the same crypto and its whole balance is credited.
 */
export function DepositDialog({ account, accountStatus = "active", prices = {}, currency = "USD", clientEmail, readOnly = false }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const send = useServerFn(requestDeposit);
  const list = useServerFn(listLinkedAccounts);
  const [open, setOpen] = useState(false);
  const [sourceId, setSourceId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const enabled = String(accountStatus || "active").toLowerCase() === "active";
  const asset = String(account.asset || "").toUpperCase();

  const linked = useQuery({
    queryKey: ["linked-accounts", clientEmail || "me"],
    queryFn: () => list({ data: clientEmail ? { clientEmail } : {} }),
    enabled: open,
  });
  const wallets = (linked.data?.items || []).filter(
    (row) => row.kind === "wallet" && String(row.asset || "").toUpperCase() === asset,
  );

  const source = wallets.find((row) => row.id === sourceId);
  const amount = Number(source?.confirmed_balance ?? source?.balance ?? 0) || 0;
  const value = amount * (Number(prices[asset]) || 0);

  const start = () => {
    setSourceId("");
    setError("");
    setSent(false);
    setOpen(true);
  };

  const submit = async () => {
    if (readOnly || !sourceId) return;
    setBusy(true);
    setError("");
    try {
      await send({ data: { asset, accountLabel: account.label, sourceId } });
      await queryClient.invalidateQueries({ queryKey: ["account-requests"] });
      setSent(true);
    } catch {
      setError(t("ac.depositFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={start}
        disabled={!enabled}
        className={cn(
          "inline-flex h-7 items-center gap-1 rounded-[3px] border px-2 text-[10.5px] font-medium transition",
          enabled
            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            : "cursor-not-allowed border-dash-line bg-slate-50 text-navy/30",
        )}
      >
        <ArrowDownLeft className="h-3 w-3" aria-hidden="true" />
        {t("ac.deposit")}
      </button>

      <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <DialogContent className="max-w-[440px] gap-0 rounded-[3px] p-0">
          <DialogHeader className="border-b border-dash-line px-5 py-3.5">
            <DialogTitle className="text-[12.5px] font-semibold text-navy">{t("ac.deposit")}</DialogTitle>
            <DialogDescription className="mt-0.5 text-[11px] leading-relaxed text-navy/50">
              {account.label}
            </DialogDescription>
          </DialogHeader>

          {!sent ? (
            <div className="max-h-[74vh] space-y-4 overflow-y-auto px-5 py-4">
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
                  1 · {t("ac.depositSource")}
                </p>
                {linked.isLoading ? (
                  <div className="space-y-1.5">
                    <div className="h-10 animate-pulse rounded-[3px] bg-navy/5" />
                    <div className="h-10 animate-pulse rounded-[3px] bg-navy/5" />
                  </div>
                ) : wallets.length > 0 ? (
                  <div className="space-y-1.5">
                    {wallets.map((wallet) => {
                      const active = sourceId === wallet.id;
                      return (
                        <button
                          key={wallet.id}
                          type="button"
                          onClick={() => setSourceId(wallet.id)}
                          aria-pressed={active}
                          className={cn(
                            "flex w-full items-center gap-2.5 rounded-[3px] border px-3 py-2 text-left transition",
                            active
                              ? "border-dash-navy bg-dash-navy/[0.04] ring-1 ring-dash-navy/10"
                              : "border-dash-line bg-white hover:border-navy/30",
                          )}
                        >
                          <CurrencyMark code={wallet.asset} size={16} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[11.5px] font-medium text-navy">
                              {wallet.institution}
                            </span>
                            <span className="block truncate text-[9.5px] text-navy/45">
                              {[wallet.network, wallet.address].filter(Boolean).join(" · ")}
                            </span>
                          </span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-dash-red" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-[3px] border border-dashed border-dash-line bg-white px-3 py-2.5 text-[10.5px] leading-relaxed text-navy/55">
                    {t("ac.noDepositSource", { asset })}
                  </p>
                )}
                <p className="mt-1 text-[10.5px] leading-relaxed text-navy/45">{t("ac.depositSourceHint")}</p>
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
                  2 · {t("ac.amount")}
                </p>
                <div className="flex items-center justify-between gap-3 rounded-[3px] border border-dash-line bg-navy/[0.03] px-3 py-2.5">
                  <span className="flex min-w-0 items-center gap-2">
                    <CurrencyMark code={asset} size={16} />
                    <span className="truncate text-[13px] font-semibold tabular-nums text-navy">
                      {tokenAmount(amount, cryptoDecimals(asset))} {asset}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-[10.5px] font-medium text-navy/45">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    {value > 0 ? fiat(value, currency) : t("ac.fullBalance")}
                  </span>
                </div>
                <p className="mt-1 text-[10.5px] leading-relaxed text-navy/45">{t("ac.depositAmountHint")}</p>
              </div>

              {error && <p className="text-[11px] text-dash-red">{error}</p>}

              {readOnly && (
                <p className="rounded-[3px] border border-dashed border-amber-300 bg-amber-50 px-3 py-2 text-[10.5px] leading-relaxed text-amber-800">
                  {t("ac.previewOnly")}
                </p>
              )}

              <button
                type="button"
                onClick={submit}
                disabled={busy || readOnly || !sourceId}
                className={cn(btn.primary, "w-full")}
              >
                {busy ? <Spinner /> : <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />}
                {busy ? t("ac.sending") : t("ac.depositSubmit")}
              </button>
            </div>
          ) : (
            <div className="px-5 py-5 text-center">
              <span className="mx-auto grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                <Check className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-2.5 text-[12.5px] font-semibold text-navy">{t("ac.depositSent")}</p>
              <p className="mx-auto mt-1 max-w-[300px] text-[11px] leading-relaxed text-navy/50">
                {t("ac.depositSentBody")}
              </p>
              <p className="mt-2 text-[10.5px] tabular-nums text-navy/45">
                {tokenAmount(amount, cryptoDecimals(asset))} {asset}
                {value > 0 ? ` · ${fiat(value, currency)}` : ""}
              </p>
              <button type="button" onClick={() => setOpen(false)} className={cn(btn.ghost, "mt-4 w-full")}>
                {t("ac.close")}
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}