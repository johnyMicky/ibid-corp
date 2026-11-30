import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Wallet } from "lucide-react";
import { Card, CardHeader, EmptyState, Spinner, btn, inputClass } from "@/components/dash/primitives";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { WalletPicker } from "@/components/dash/exchange/WalletPicker";
import { useI18n } from "@/lib/i18n";
import { ASSET_CODES, fiat, round, sanitizeAmount, tokenAmount } from "@/lib/crypto-assets";
import { cryptoDecimals } from "@/lib/crypto-catalog";
import { createExchangeRequest } from "@/lib/exchange-fns";
import { cn } from "@/lib/utils";

/** Exchange one crypto for another: wallet, receiving account, amount or value. */
export function ExchangeCard({ wallets = [], prices = {}, currency = "USD", onSubmitted, readOnly = false }) {
  const { t } = useI18n();
  const submit = useServerFn(createExchangeRequest);

  const fromOptions = wallets.filter((wallet) => wallet.accounts.length > 0).map((wallet) => wallet.code);
  const firstFrom = fromOptions[0] || ASSET_CODES[0];

  const [fromAsset, setFromAsset] = useState(firstFrom);
  const [toAsset, setToAsset] = useState(ASSET_CODES.find((code) => code !== firstFrom) || "ETH");
  const [fromAccountId, setFromAccountId] = useState(null);
  const [toAccountId, setToAccountId] = useState(null);
  const [mode, setMode] = useState("amount");
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const mutation = useMutation({
    mutationFn: (payload) => submit({ data: payload }),
    onSuccess: (record) => {
      setResult(record);
      setInput("");
      onSubmitted?.();
    },
    onError: (err) => setError(err?.message || t("ex.failed")),
  });

  const fromWallet = wallets.find((wallet) => wallet.code === fromAsset);
  const fromAccounts = fromWallet?.accounts || [];
  const fromAccount = fromAccounts.find((row) => row.id === fromAccountId) || fromAccounts[0] || null;

  const toWallet = wallets.find((wallet) => wallet.code === toAsset);
  const toAccounts =
    toWallet?.accounts?.length > 0
      ? toWallet.accounts
      : [{ id: "main", label: t("ex.mainAccount"), value: "Main account", quantity: 0 }];
  const toAccount = toAccounts.find((row) => row.id === toAccountId) || toAccounts[0];

  const priceFrom = Number(prices[fromAsset]) || 0;
  const priceTo = Number(prices[toAsset]) || 0;
  const entered = Number(input) || 0;
  const fromAmount = mode === "amount" ? entered : priceFrom > 0 ? entered / priceFrom : 0;
  const available = fromAccount?.quantity || 0;
  const toAmount = priceFrom > 0 && priceTo > 0 ? (fromAmount * priceFrom) / priceTo : 0;
  const rate = priceTo > 0 ? priceFrom / priceTo : 0;
  const tooMuch = fromAmount > available + 1e-9;
  const priced = priceFrom > 0 && priceTo > 0;

  const changeFromAsset = (code) => {
    setFromAsset(code);
    setFromAccountId(null);
    setResult(null);
    setError("");
    if (code === toAsset) setToAsset(ASSET_CODES.find((item) => item !== code) || toAsset);
  };

  const changeToAsset = (code) => {
    setToAsset(code);
    setToAccountId(null);
    setResult(null);
    setError("");
  };

  const finish = () => {
    setError("");
    if (!fromAccount) return;
    if (!(fromAmount > 0)) return setError(t("ex.amountRequired"));
    if (tooMuch) return setError(t("ex.insufficient"));
    if (!priced) return setError(t("ex.noPrice"));
    mutation.mutate({
      fromAsset,
      fromAccount: fromAccount.value,
      fromAmount: round(fromAmount, cryptoDecimals(fromAsset)),
      toAsset,
      toAccount: toAccount.value,
    });
  };

  if (fromOptions.length === 0) {
    return (
      <Card>
        <CardHeader title={t("ex.title")} subtitle={t("ex.subtitle")} />
        <EmptyState icon={Wallet} title={t("ex.noWallets")} body={t("ex.noWalletsBody")} />
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader title={t("ex.title")} subtitle={t("ex.subtitle")} />

      <div className="grid gap-5 p-5 md:grid-cols-[1fr_auto_1fr] md:items-start">
        <div className="space-y-3">
          <WalletPicker
            title={t("ex.from")}
            options={fromOptions}
            wallets={wallets}
            asset={fromAsset}
            onAssetChange={changeFromAsset}
            accounts={fromAccounts}
            accountId={fromAccount?.id}
            onAccountChange={(id) => {
              setFromAccountId(id);
              setResult(null);
              setError("");
            }}
          />

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
                {t("ex.amount")}
              </span>
              <div className="flex items-center rounded-[3px] border border-dash-line bg-white p-0.5">
                {[
                  ["amount", "ex.amount"],
                  ["value", "ex.value"],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMode(key)}
                    className={cn(
                      "rounded-[2px] px-2 py-[3px] text-[10px] font-medium transition",
                      mode === key ? "bg-navy text-white" : "text-navy/50 hover:text-navy",
                    )}
                  >
                    {t(label)}
                  </button>
                ))}
              </div>
            </div>
            <div className="relative">
              <input
                inputMode="decimal"
                value={input}
                onChange={(event) => {
                  setInput(sanitizeAmount(event.target.value));
                  setResult(null);
                  setError("");
                }}
                placeholder="0.00"
                className={cn(inputClass, "h-11 pr-16 text-[15px] tabular-nums")}
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-navy/45">
                {mode === "amount" ? fromAsset : currency}
              </span>
            </div>
            <p className="mt-1.5 text-[10.5px] text-navy/45">
              {t("ex.available", { amount: tokenAmount(available, cryptoDecimals(fromAsset)), asset: fromAsset })}
              {mode === "value" && fromAmount > 0
                ? ` · ${tokenAmount(fromAmount, cryptoDecimals(fromAsset))} ${fromAsset}`
                : ""}
            </p>
          </div>
        </div>

        <div className="hidden pt-16 md:block">
          <ArrowRight className="h-4 w-4 text-navy/25" aria-hidden="true" />
        </div>

        <div className="space-y-3">
          <WalletPicker
            title={t("ex.to")}
            options={ASSET_CODES.filter((code) => code !== fromAsset)}
            wallets={wallets}
            asset={toAsset}
            onAssetChange={changeToAsset}
            accounts={toAccounts}
            accountId={toAccount?.id}
            onAccountChange={(id) => {
              setToAccountId(id);
              setResult(null);
              setError("");
            }}
          />

          <div>
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
              {t("ex.receive")}
            </span>
            <div className="flex h-11 items-center justify-between gap-2 rounded-[3px] border border-dash-line bg-navy/[0.03] px-2.5">
              <span className="flex items-center gap-1.5 text-[15px] font-medium tabular-nums text-navy">
                <CurrencyMark code={toAsset} size={16} />
                {toAmount > 0 ? tokenAmount(toAmount, cryptoDecimals(toAsset)) : "0"}
              </span>
              <span className="text-[11px] font-medium text-navy/45">{toAsset}</span>
            </div>
            <p className="mt-1.5 text-[10.5px] text-navy/45">
              {priced
                ? `${t("ex.rate")} · 1 ${fromAsset} = ${tokenAmount(rate, 6)} ${toAsset}`
                : t("ex.noPrice")}
              {fromAmount > 0 && priced ? ` · ${fiat(fromAmount * priceFrom, currency)}` : ""}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <p className="mx-5 mb-3 rounded-[3px] border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700">
          {error}
        </p>
      )}

      {result && !error && (
        <p className="mx-5 mb-3 rounded-[3px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-700">
          <span className="font-semibold">{t("ex.sent")}</span>{" "}
          {t("ex.sentBody", { reference: result.reference || "—" })}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dash-line px-5 py-3">
        <p className="text-[10.5px] text-navy/45">
          {readOnly ? t("ac.previewOnly") : tooMuch ? t("ex.insufficient") : t("ex.rateNote")}
        </p>
        <button
          type="button"
          onClick={finish}
          disabled={readOnly || mutation.isPending || !(fromAmount > 0) || tooMuch || !priced}
          className={btn.primary}
        >
          {mutation.isPending ? <Spinner /> : null}
          {mutation.isPending ? t("ex.sending") : t("ex.finish")}
        </button>
      </div>
    </Card>
  );
}