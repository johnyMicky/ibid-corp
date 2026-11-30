import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Card, CardHeader, Field, Input, btn } from "../primitives";

export const money = (value, currency) =>
  Number(value || 0).toLocaleString("en-US", { style: "currency", currency, maximumFractionDigits: 2 });

export const tokenAmount = (value, decimals = 8) => {
  const number = Number(value || 0);
  if (!number) return "0";
  return number.toFixed(decimals).replace(/\.?0+$/, "");
};

export function ValuationCalculator({ rates, onRefresh, refreshing }) {
  const { t } = useI18n();
  const [asset, setAsset] = useState("BTC");
  const [mode, setMode] = useState("usd");
  const [usdInput, setUsdInput] = useState("1000");
  const [qtyInput, setQtyInput] = useState("");

  const price = (rates?.assets || []).find((item) => item.code === asset) || { usd: 0, eur: 0, gbp: 0, decimals: 8 };
  const priceUsd = Number(price.usd) || 0;
  const quantity = mode === "usd" ? (priceUsd ? (Number(usdInput) || 0) / priceUsd : 0) : Number(qtyInput) || 0;
  const usdValue = mode === "usd" ? Number(usdInput) || 0 : quantity * priceUsd;
  const eurValue = priceUsd ? usdValue * (price.eur / priceUsd) : 0;
  const gbpValue = priceUsd ? usdValue * (price.gbp / priceUsd) : 0;

  const updated = price.lastUpdated
    ? new Date(price.lastUpdated).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
    : "—";

  return (
    <Card>
      <CardHeader
        title={t("val.title")}
        subtitle={t("val.subtitle")}
        action={
          <button type="button" onClick={onRefresh} disabled={refreshing} className={btn.ghost}>
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            {t("val.refresh")}
          </button>
        }
      />

      <div className="space-y-4 p-5">
        <div className="flex flex-wrap gap-1.5">
          {(rates?.assets || []).map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => setAsset(item.code)}
              className={cn(
                "rounded-[3px] border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] transition",
                asset === item.code
                  ? "border-dash-navy bg-dash-navy text-white"
                  : "border-dash-line bg-white text-navy/55 hover:border-navy/25",
              )}
            >
              {item.code}
            </button>
          ))}
          {rates?.stale && (
            <span className="ml-auto inline-flex items-center rounded-[2px] border border-amber-300 bg-amber-50 px-1.5 py-[2px] text-[9px] font-semibold uppercase tracking-[0.1em] text-amber-700">
              {t("val.stale")}
            </span>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[3px] border border-dash-line bg-dash-bg/60 px-3 py-2.5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">{t("val.marketPrice")}</p>
            <p className="mt-1 font-heading text-[22px] leading-none text-navy">{money(priceUsd, "USD")}</p>
            <p className="mt-1 text-[10.5px] text-navy/45">
              {money(price.eur, "EUR")} · {money(price.gbp, "GBP")}
            </p>
          </div>
          <div className="rounded-[3px] border border-dash-line px-3 py-2.5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">{t("val.source")}</p>
            <p className="mt-1 text-[12px] font-medium text-navy">{rates?.source || "—"}</p>
            <p className="mt-1 text-[10.5px] text-navy/45">
              {t("val.updated")}: {updated}
            </p>
          </div>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setMode("usd")}
            className={cn(
              "rounded-[3px] border px-3 py-1.5 text-[11px] transition",
              mode === "usd" ? "border-dash-red bg-dash-red/5 text-dash-red" : "border-dash-line text-navy/55",
            )}
          >
            {t("val.modeUsd")}
          </button>
          <button
            type="button"
            onClick={() => setMode("qty")}
            className={cn(
              "rounded-[3px] border px-3 py-1.5 text-[11px] transition",
              mode === "qty" ? "border-dash-red bg-dash-red/5 text-dash-red" : "border-dash-line text-navy/55",
            )}
          >
            {t("val.modeQty")}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {mode === "usd" ? (
            <Field label={t("val.usdAmount")}>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={usdInput}
                onChange={(event) => setUsdInput(event.target.value)}
              />
            </Field>
          ) : (
            <Field label={t("val.quantity")}>
              <Input
                type="number"
                min="0"
                step="0.00000001"
                value={qtyInput}
                onChange={(event) => setQtyInput(event.target.value)}
              />
            </Field>
          )}
          <div className="rounded-[3px] border border-dash-line px-3 py-2.5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">
              {mode === "usd" ? t("val.quantity") : t("val.usdAmount")}
            </p>
            <p className="mt-1 font-mono text-[13px] text-navy">
              {mode === "usd" ? `${tokenAmount(quantity, price.decimals)} ${asset}` : money(usdValue, "USD")}
            </p>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          {[
            { label: t("val.usd"), value: money(usdValue, "USD") },
            { label: t("val.eur"), value: money(eurValue, "EUR") },
            { label: t("val.gbp"), value: money(gbpValue, "GBP") },
          ].map((item) => (
            <div key={item.label} className="rounded-[3px] border border-dash-line bg-white px-3 py-2.5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">{item.label}</p>
              <p className="mt-1 font-heading text-[18px] leading-none text-navy">{item.value}</p>
            </div>
          ))}
        </div>

        <p className="text-[10px] leading-relaxed text-navy/40">{t("val.estimate")}</p>
      </div>
    </Card>
  );
}