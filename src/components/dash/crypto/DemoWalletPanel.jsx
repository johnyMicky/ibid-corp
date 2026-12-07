import { useEffect, useState } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  buildAssetRows,
  decimalsFor,
  fiat,
  quantityFromUsd,
  sanitizeAmount,
  tokenAmount,
  usdFromQuantity,
} from "@/lib/crypto-assets";
import { cn } from "@/lib/utils";
import { Card, CardHeader, Field, Input, Select, btn, formatDateTime } from "../primitives";
import { AssetIcon } from "./AssetIcon";

/**
 * Simulated balance adjustments. The same two-mode calculator as the research
 * record form: a quantity or a USD value, converted at the live market price.
 */
export function DemoWalletPanel({ balances = [], rates, currency = "USD", onAdjust, onReset, saving }) {
  const { t } = useI18n();
  const [draft, setDraft] = useState({});

  const { rows: cryptoRows, total } = buildAssetRows(balances, rates, currency);
  const fiatRows = balances.filter((row) => ["USD", "EUR", "GBP"].includes(row.asset))
    .map((row) => ({ ...row, code: row.asset, name: row.asset, isFiat: true }));
  const rows = [...cryptoRows, ...fiatRows];

  useEffect(() => {
    const next = {};
    rows.forEach((row) => {
      next[row.code] = { action: "add", mode: "qty", amount: "", description: "" };
    });
    setDraft(next);
  }, [balances.length]);

  const setField = (asset, patch) =>
    setDraft((current) => ({ ...current, [asset]: { ...(current[asset] || {}), ...patch } }));

  const quoteFor = (code) => (rates?.assets || []).find((item) => item.code === code) || null;

  return (
    <Card>
      <CardHeader
        title={t("cr.demoAdjust")}
        subtitle={t("cr.demoAdjustSub")}
        action={
          <button type="button" onClick={onReset} className={btn.ghost}>
            <RotateCcw className="h-3.5 w-3.5" />
            {t("cr.demoReset")}
          </button>
        }
      />

      <div className="border-b border-dash-line bg-amber-50 px-5 py-2.5">
        <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-amber-700">
          <AlertTriangle className="h-3.5 w-3.5" />
          {t("demo.banner")}
        </p>
      </div>

      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
        {rows.map((row) => {
          const entry = draft[row.code] || { action: "add", mode: "qty", amount: "", description: "" };
          const quote = quoteFor(row.code);
          const price = Number(quote?.usd) || 0;
          const priceReady = row.isFiat || price > 0;
          const decimals = decimalsFor(row.code);
          const derivedQuantity = entry.mode === "qty" ? Number(entry.amount) || 0 : quantityFromUsd(entry.amount, price, row.code) ?? 0;
          const derivedUsd = entry.mode === "qty" ? usdFromQuantity(entry.amount, price) : Number(entry.amount) || 0;
          const amount = Number(entry.amount) || 0;

          return (
            <div key={row.code} className="rounded-[3px] border border-dashed border-amber-300 bg-white p-4">
              <div className="flex items-center gap-2.5">
                <AssetIcon asset={row.code} size={28} />
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] font-semibold text-navy">{row.name}</p>
                  <p className="text-[9px] uppercase tracking-[0.14em] text-navy/40">{row.code}</p>
                </div>
              </div>

              <div className="mt-3 space-y-1 border-b border-dash-line pb-3 text-[10.5px]">
                <p className="flex justify-between gap-2">
                  <span className="text-navy/45">{t("cr.quantity")}</span>
                  <span className="font-mono text-navy">{tokenAmount(row.quantity, row.decimals)}</span>
                </p>
                <p className="flex justify-between gap-2">
                  <span className="text-navy/45">{t("cr.value")}</span>
                  <span className="tabular-nums font-medium text-navy">{row.isFiat ? fiat(row.quantity, row.code) : fiat(row.value, currency)}</span>
                </p>
                {!row.isFiat && <p className="flex justify-between gap-2">
                  <span className="text-navy/45">{t("cr.marketPrice")}</span>
                  <span className="tabular-nums text-navy/70">{priceReady ? fiat(price, "USD") : "—"}</span>
                </p>}
                <p className="text-[9px] text-navy/35">
                  {quote?.lastUpdated ? formatDateTime(quote.lastUpdated) : ""}
                </p>
              </div>

              <div className="mt-3 space-y-2">
                <Field label={t("cr.action")}>
                  <Select value={entry.action} onChange={(event) => setField(row.code, { action: event.target.value })}>
                    <option value="add">{t("cr.add")}</option>
                    <option value="deduct">{t("cr.deduct")}</option>
                    <option value="set">{t("cr.set")}</option>
                  </Select>
                </Field>

                {!row.isFiat && <div className="flex gap-1.5">
                  {[
                    { code: "qty", label: t("cr.modeQty") },
                    { code: "usd", label: t("cr.modeUsd") },
                  ].map((option) => (
                    <button
                      key={option.code}
                      type="button"
                      onClick={() => setField(row.code, { mode: option.code })}
                      className={cn(
                        "rounded-[3px] border px-2 py-1 text-[10px] transition",
                        entry.mode === option.code
                          ? "border-dash-red bg-dash-red/5 text-dash-red"
                          : "border-dash-line text-navy/55 hover:border-navy/25",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>}

                <Field label={entry.mode === "qty" ? t("cr.quantity") : t("cr.usdValue")}>
                  <Input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={entry.amount}
                    onChange={(event) => setField(row.code, { amount: sanitizeAmount(event.target.value) })}
                    placeholder={entry.mode === "qty" ? "0.10000000" : "1000.00"}
                  />
                </Field>

                {!row.isFiat && <div className="rounded-[3px] border border-dash-red/30 bg-dash-red/[0.03] px-2.5 py-2">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-navy/40">
                    {entry.mode === "qty" ? t("cr.usdValue") : t("cr.quantity")}
                  </p>
                  <p className="mt-0.5 break-all font-mono text-[12px] text-navy">
                    {!priceReady
                      ? "—"
                      : entry.mode === "qty"
                        ? fiat(derivedUsd ?? 0, "USD")
                        : `${tokenAmount(derivedQuantity, decimals)} ${row.code}`}
                  </p>
                </div>}

                <Field label={t("cr.description")}>
                  <Input
                    value={entry.description}
                    onChange={(event) => setField(row.code, { description: event.target.value })}
                  />
                </Field>

                <Field label={t("cr.internal")}>
                  <Input value={entry.internalComment || ""} maxLength={2000}
                    onChange={(event) => setField(row.code, { internalComment: event.target.value })} />
                </Field>

                <button
                  type="button"
                  disabled={saving || !priceReady || !entry.amount || (entry.action !== "set" && !(amount > 0))}
                  onClick={() =>
                    onAdjust({
                      asset: row.code,
                      action: entry.action,
                      mode: entry.mode,
                      amount,
                      description: entry.description,
                      internalComment: entry.internalComment,
                    })
                  }
                  className={`${btn.primary} w-full`}
                >
                  {t("cr.apply")}
                </button>
                {!priceReady && <p className="text-[9.5px] text-amber-700">{t("cr.priceUnavailableHint")}</p>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dash-line px-5 py-3">
        <p className="text-[10.5px] text-navy/50">
          {t("cr.total")}: <span className="font-medium text-navy">{fiat(total, currency)}</span>
        </p>
        <p className="text-[10px] text-navy/40">{t("demo.noFunds")}</p>
      </div>
    </Card>
  );
}