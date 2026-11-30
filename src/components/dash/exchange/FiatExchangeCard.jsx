import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Landmark, Wallet } from "lucide-react";
import { Card, CardHeader, EmptyState, Spinner, btn, inputClass } from "@/components/dash/primitives";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { WalletPicker } from "@/components/dash/exchange/WalletPicker";
import { FiatBankPicker } from "@/components/dash/exchange/FiatBankPicker";
import { useI18n } from "@/lib/i18n";
import { fiat, priceIn, round, sanitizeAmount, tokenAmount } from "@/lib/crypto-assets";
import { cryptoDecimals } from "@/lib/crypto-catalog";
import { createFiatExchangeRequest } from "@/lib/fiat-exchange-fns";
import { cn } from "@/lib/utils";

/**
 * Exchange cryptocurrency into fiat on a crypto-friendly bank account the desk
 * opened for the client: wallet, bank account, amount and the currency.
 */
export function FiatExchangeCard({
  wallets = [],
  banks = [],
  quotes = [],
  preferredCurrency = "USD",
  onSubmitted,
  readOnly = false,
}) {
  const { t } = useI18n();
  const submit = useServerFn(createFiatExchangeRequest);

  const fromOptions = wallets.filter((wallet) => wallet.accounts.length > 0).map((wallet) => wallet.code);
  const firstFrom = fromOptions[0] || "BTC";
  const firstBank = banks[0] || null;

  const [fromAsset, setFromAsset] = useState(firstFrom);
  const [fromAccountId, setFromAccountId] = useState(null);
  const [bankId, setBankId] = useState(firstBank?.id || null);
  const [toCurrency, setToCurrency] = useState(firstBank?.currency || preferredCurrency);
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
  const bank = banks.find((row) => row.id === bankId) || firstBank;

  const price = priceIn(quotes.find((quote) => quote.code === fromAsset), toCurrency);
  const entered = Number(input) || 0;
  const fromAmount = mode === "amount" ? entered : price > 0 ? entered / price : 0;
  const available = fromAccount?.quantity || 0;
  const fiatAmount = fromAmount * price;
  const tooMuch = fromAmount > available + 1e-9;
  const priced = price > 0;

  const reset = () => {
    setResult(null);
    setError("");
  };

  const finish = () => {
    setError("");
    if (!fromAccount || !bank) return;
    if (!(fromAmount > 0)) return setError(t("ex.amountRequired"));
    if (tooMuch) return setError(t("ex.insufficient"));
    if (!priced) return setError(t("ex.noPrice"));
    mutation.mutate({
      fromAsset,
      fromAccount: fromAccount.value,
      fromAmount: round(fromAmount, cryptoDecimals(fromAsset)),
      currency: toCurrency,
      bankRequestId: bank.id,
    });
  };

  if (banks.length === 0) {
    return (
      <Card>
        <CardHeader title={t("fx.title")} subtitle={t("fx.subtitle")} />
        <EmptyState icon={Landmark} title={t("fx.noBanks")} body={t("fx.noBanksBody")} />
      </Card>
    );
  }

  if (fromOptions.length === 0) {
    return (
      <Card>
        <CardHeader title={t("fx.title")} subtitle={t("fx.subtitle")} />
        <EmptyState icon={Wallet} title={t("ex.noWallets")} body={t("ex.noWalletsBody")} />
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader title={t("fx.title")} subtitle={t("fx.subtitle")} />

      <div className="grid gap-5 p-5 md:grid-cols-[1fr_auto_1fr] md:items-start">
        <div className="space-y-3">
          <WalletPicker
            title={t("ex.from")}
            options={fromOptions}
            wallets={wallets}
            asset={fromAsset}
            onAssetChange={(code) => {
              setFromAsset(code);
              setFromAccountId(null);
              reset();
            }}
            accounts={fromAccounts}
            accountId={fromAccount?.id}
            onAccountChange={(id) => {
              setFromAccountId(id);
              reset();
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
                    onClick={() => {
                      setMode(key);
                      reset();
                    }}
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
                  reset();
                }}
                placeholder="0.00"
                className={cn(inputClass, "h-11 pr-16 text-[15px] tabular-nums")}
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-navy/45">
                {mode === "amount" ? fromAsset : toCurrency}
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
          <FiatBankPicker
            banks={banks}
            value={bank?.id}
            onChange={(id) => {
              setBankId(id);
              const next = banks.find((row) => row.id === id);
              if (next?.currency) setToCurrency(next.currency);
              reset();
            }}
            currency={toCurrency}
            onCurrencyChange={(code) => {
              setToCurrency(code);
              reset();
            }}
          />

          <div>
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
              {t("fx.receive")}
            </span>
            <div className="flex h-11 items-center justify-between gap-2 rounded-[3px] border border-dash-line bg-navy/[0.03] px-2.5">
              <span className="flex items-center gap-1.5 text-[15px] font-medium tabular-nums text-navy">
                <CurrencyMark code={toCurrency} size={16} />
                {fiatAmount > 0 ? fiat(fiatAmount, toCurrency) : "0"}
              </span>
              <span className="text-[11px] font-medium text-navy/45">{toCurrency}</span>
            </div>
            <p className="mt-1.5 text-[10.5px] text-navy/45">
              {priced ? `${t("ex.rate")} · 1 ${fromAsset} = ${fiat(price, toCurrency)}` : t("ex.noPrice")}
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
          disabled={readOnly || mutation.isPending || !(fromAmount > 0) || tooMuch || !priced || !bank}
          className={btn.primary}
        >
          {mutation.isPending ? <Spinner /> : null}
          {mutation.isPending ? t("ex.sending") : t("ex.finish")}
        </button>
      </div>
    </Card>
  );
}