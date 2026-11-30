import { Pencil, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { formatDate } from "../primitives";
import { money, tokenAmount } from "./ValuationCalculator";

const TONES = {
  client_reported: "border-navy/15 bg-navy/5 text-navy/55",
  documented: "border-blue-200 bg-blue-50 text-blue-700",
  verified: "border-purple-200 bg-purple-50 text-purple-700",
  confirmed_recovery: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const LABEL_KEYS = {
  client_reported: "val.clientReported",
  documented: "val.documented",
  verified: "val.verified",
  confirmed_recovery: "val.confirmed",
};

export function CryptoRecordsTable({ records, rates, onEdit, onDelete, showCase = true, readOnly = false }) {
  const { t } = useI18n();
  const priceFor = (asset) => Number((rates?.assets || []).find((item) => item.code === asset)?.usd) || 0;

  if (!records.length) {
    return <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("val.empty")}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] border-collapse text-left">
        <thead>
          <tr>
            {[
              t("val.asset"),
              t("val.quantity"),
              t("val.original"),
              t("val.current"),
              t("val.verification"),
              t("val.evidence"),
              showCase ? t("val.case") : null,
              t("dash.updated"),
              readOnly ? null : t("act.actions"),
            ]
              .filter(Boolean)
              .map((header) => (
                <th
                  key={header}
                  className="border-b border-dash-line px-4 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35"
                >
                  {header}
                </th>
              ))}
          </tr>
        </thead>
        <tbody>
          {records.map((record) => {
            const price = priceFor(record.asset);
            const current = (Number(record.quantity) || 0) * price;
            const decimals = record.asset === "USDT" ? 2 : 8;
            return (
              <tr key={record.id} className="border-b border-dash-line/70 last:border-0">
                <td className="px-4 py-2.5 text-[11.5px] font-semibold uppercase text-navy">{record.asset}</td>
                <td className="px-4 py-2.5 font-mono text-[11px] text-navy/70">{tokenAmount(record.quantity, decimals)}</td>
                <td className="whitespace-nowrap px-4 py-2.5 text-[11px] text-navy/60">
                  {money(record.original_usd, "USD")}
                  <span className="ml-1 text-[9.5px] text-navy/35">{formatDate(record.created_date)}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-2.5 text-[11px] font-medium text-navy">
                  {price ? money(current, "USD") : "—"}
                </td>
                <td className="px-4 py-2.5">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-[2px] border px-1.5 py-[2px] text-[9px] font-medium uppercase tracking-[0.08em]",
                      TONES[record.verification_status] || TONES.client_reported,
                    )}
                  >
                    {t(LABEL_KEYS[record.verification_status] || LABEL_KEYS.client_reported)}
                  </span>
                </td>
                <td className="max-w-[190px] truncate px-4 py-2.5 text-[10.5px] text-navy/50">
                  {record.evidence_source || "—"}
                </td>
                {showCase && (
                  <td className="px-4 py-2.5 text-[10.5px] text-navy/50">{record.case_reference || "—"}</td>
                )}
                <td className="whitespace-nowrap px-4 py-2.5 text-[10.5px] text-navy/45">
                  {formatDate(record.updated_date)}
                </td>
                {!readOnly && (
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <div className="flex items-center gap-1">
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(record)}
                          className="rounded-[3px] border border-dash-line p-1.5 text-navy/50 hover:text-navy"
                          aria-label={t("val.edit")}
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(record)}
                          className="rounded-[3px] border border-dash-line p-1.5 text-navy/50 hover:text-dash-red"
                          aria-label={t("val.delete")}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}