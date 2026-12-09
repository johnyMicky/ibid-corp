import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Repeat } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner, btn } from "@/components/dash/primitives";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { createExchangeRequest } from "@/lib/exchange-fns";
import { listLinkedAccounts } from "@/lib/link-fns";
import { ASSET_CODES, sanitizeAmount, tokenAmount } from "@/lib/crypto-assets";
import { cryptoDecimals } from "@/lib/crypto-catalog";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Exchanging the confirmed balance of one wallet for another cryptocurrency. The
 * rate is calculated on the server from the live market, and the request waits
 * for an administrator.
 */
export function ExchangeDialog({ asset, fromAccount = "Main account", available = 0, clientEmail, readOnly = false }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const send = useServerFn(createExchangeRequest);
  const list = useServerFn(listLinkedAccounts);

  const [open, setOpen] = useState(false);
  const [fromAmount, setFromAmount] = useState("");
  const [toAsset, setToAsset] = useState("");
  const [toAccount, setToAccount] = useState("Main account");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const fromAsset = String(asset || "").toUpperCase();
  const amountAvailable = Number(available) || 0;
  const targets = ASSET_CODES.filter((code) => code !== fromAsset);

  const linked = useQuery({
    queryKey: ["linked-accounts", clientEmail || "me"],
    queryFn: () => list({ data: clientEmail ? { clientEmail } : {} }),
    enabled: open && Boolean(toAsset),
  });
  const wallets = (linked.data?.items || []).filter(
    (row) => row.kind === "wallet" && String(row.asset || "").toUpperCase() === toAsset,
  );

  const start = () => {
    setFromAmount(amountAvailable ? String(amountAvailable) : "");
    setToAsset(targets[0] || "");
    setToAccount("Main account");
    setNote("");
    setError("");
    setSent(false);
    setOpen(true);
  };

  const submit = async () => {
    if (readOnly) return;
    const amount = Number(fromAmount);
    if (!(amount > 0)) {
      setError(t("ex.amountRequired"));
      return;
    }
    if (!toAsset) return;
    setBusy(true);
    setError("");
    try {
      await send({
        data: {
          fromAsset,
          fromAccount: fromAccount || "Main account",
          fromAmount: amount,
          toAsset,
          toAccount: toAccount || "Main account",
          note: note.trim() || undefined,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["account-requests"] });
      await queryClient.invalidateQueries({ queryKey: ["exchange-requests"] });
      setSent(true);
    } catch (cause) {
      setError(cause?.message || t("ex.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={start}
        disabled={readOnly || amountAvailable <= 0}
        title={readOnly ? t("bk.readOnly") : undefined}
        className={cn(btn.ghost, (readOnly || amountAvailable <= 0) && "cursor-not-allowed opacity-50")}
      >
        <Repeat className="h-3 w-3" aria-hidden="true" />
        {t("ex.exchange")}
      </button>

      <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <DialogContent className="max-w-[440px] gap-0 rounded-[3px] p-0">
          <DialogHeader className="border-b border-dash-line px-5 py-3.5">
            <DialogTitle className="text-[12.5px] font-semibold text-navy">{t("ex.exchange")}</DialogTitle>
            <DialogDescription className="mt-0.5 text-[11px] leading-relaxed text-navy/50">
              {fromAccount}
            </DialogDescription>
          </DialogHeader>

          {!sent ? (
            <div className="max-h-[74vh] space-y-4 overflow-y-auto px-5 py-4">
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
                  1 · {t("ex.amount")}
                </p>
                <div className="flex items-center gap-2 rounded-[3px] border border-dash-line bg-white px-3 py-2">
                  <CurrencyMark code={fromAsset} size={16} />
                  <input
                    value={fromAmount}
                    onChange={(event) => setFromAmount(sanitizeAmount(event.target.value))}
                    inputMode="decimal"
                    className="min-w-0 flex-1 bg-transparent text-[13px] font-semibold tabular-nums text-navy outline-none"
                    placeholder="0"
                  />
                  <button
                    type="button"
                    onClick={() => setFromAmount(String(amountAvailable))}
                    className="shrink-0 text-[10px] font-medium uppercase tracking-[0.08em] text-navy/50 hover:text-navy"
                  >
                    {fromAsset}
                  </button>
                </div>
                <p className="mt-1 text-[10.5px] leading-relaxed text-navy/45">
                  {t("ex.available", {
                    amount: tokenAmount(amountAvailable, cryptoDecimals(fromAsset)),
                    asset: fromAsset,
                  })}
                </p>
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
                  2 · {t("ex.chooseTarget")}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {targets.map((code) => {
                    const active = toAsset === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          setToAsset(code);
                          setToAccount("Main account");
                        }}
                        aria-pressed={active}
                        className={cn(
                          "flex items-center gap-2 rounded-[3px] border px-3 py-2 text-left text-[11.5px] font-medium transition",
                          active
                            ? "border-dash-navy bg-dash-navy/[0.04] text-navy ring-1 ring-dash-navy/10"
                            : "border-dash-line bg-white text-navy/70 hover:border-navy/30",
                        )}
                      >
                        <CurrencyMark code={code} size={14} />
                        {code}
                        {active && <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-dash-red" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
                  3 · {t("ex.account")}
                </p>
                <div className="space-y-1.5">
                  {wallets.map((wallet) => {
                    const label = wallet.institution || wallet.reference || "Main account";
                    const active = toAccount === label;
                    return (
                      <button
                        key={wallet.id}
                        type="button"
                        onClick={() => setToAccount(label)}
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
                          <span className="block truncate text-[11.5px] font-medium text-navy">{label}</span>
                          <span className="block truncate text-[9.5px] text-navy/45">
                            {[wallet.network, wallet.address].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-dash-red" aria-hidden="true" />}
                      </button>
                    );
                  })}
                  {!wallets.length && (
                    <p className="rounded-[3px] border border-dashed border-dash-line bg-white px-3 py-2.5 text-[10.5px] leading-relaxed text-navy/55">
                      {t("ex.noTarget", { asset: toAsset })}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
                  {t("ex.noteLabel")}
                </p>
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={2}
                  maxLength={300}
                  className="w-full rounded-[3px] border border-dash-line bg-white px-3 py-2 text-[11.5px] text-navy outline-none"
                />
              </div>

              {error && <p className="text-[11px] text-dash-red">{error}</p>}

              <button
                type="button"
                onClick={submit}
                disabled={busy || readOnly || !toAsset}
                className={cn(btn.primary, "w-full")}
              >
                {busy ? <Spinner /> : <Repeat className="h-3.5 w-3.5" aria-hidden="true" />}
                {busy ? t("ex.sending") : t("ex.finish")}
              </button>
            </div>
          ) : (
            <div className="px-5 py-5 text-center">
              <span className="mx-auto grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                <Check className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-2.5 text-[12.5px] font-semibold text-navy">{t("ex.sent")}</p>
              <p className="mx-auto mt-1 max-w-[300px] text-[11px] leading-relaxed text-navy/50">{t("ex.sentBody")}</p>
              <button type="button" onClick={() => setOpen(false)} className={cn(btn.ghost, "mt-4 w-full")}>
                {t("ex.close")}
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
