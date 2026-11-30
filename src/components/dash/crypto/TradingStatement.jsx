import { FileText } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { fiat, tokenAmount } from "@/lib/crypto-assets";
import { openTradingHistoryPdf } from "@/lib/trading-history-pdf";
import { statementTotals } from "@/lib/trading-totals";
import { cn } from "@/lib/utils";
import { formatDate } from "../primitives";

const dayLabel = (value) => (value ? formatDate(value) : "—");

/**
 * The trading history as a statement inside the portal: the same document the
 * PDF holds, so the desk and the client read it without leaving the site.
 */
export function TradingStatement({ record, className }) {
  const { t } = useI18n();
  const rows = record?.trading_history || [];
  if (!rows.length) return null;

  const asset = record.asset || "";
  const decimals = asset === "USDT" ? 2 : 8;
  const { deposit, start: startValue, end: endValue, profit } = statementTotals(rows);
  // The balance the account carries after each operation, so the ledger
  // reconciles with the summary instead of ending on a leveraged trade value.
  let running = startValue;
  const ledger = rows.map((row) => {
    running += Number(row.profit) || 0;
    return { ...row, balance: running };
  });
  const target = Number(record.target_amount) || 0;
  const reached = target > 0 && endValue + 0.01 >= target;
  const unconfirmed = Number(record.unconfirmed_profit) || 0;

  const facts = [
    [t("cr.pdfRecord"), record.public_id || String(record.id || "").slice(-6)],
    [t("cr.pdfCase"), record.case_reference || "—"],
    [t("cr.pdfClient"), record.client_email || "—"],
    [t("cr.pdfAsset"), asset || "—"],
    [t("cr.pdfPeriod"), `${dayLabel(record.transaction_date)} — ${dayLabel(record.transaction_end_date)}`],
    [t("cr.pdfGenerated"), dayLabel(record.updated_date || record.created_date)],
  ];

  const banks = String(record.bank || "").split(",").map((item) => item.trim()).filter(Boolean);
  const exchanges = String(record.exchange || "").split(",").map((item) => item.trim()).filter(Boolean);

  const cards = [
    { label: t("cr.op.deposit"), value: fiat(startValue, "USD"), note: tokenAmount(deposit?.quantity, decimals) + ` ${asset}` },
    { label: t("cr.profit"), value: fiat(profit, "USD"), tone: "profit" },
    { label: t("cr.finalBalance"), value: fiat(endValue, "USD"), tone: reached ? "profit" : "plain" },
  ];
  // The figure typed in beside the target: shown exactly as recorded, never added
  // to the statement totals or the balance.
  if (unconfirmed > 0) cards.push({ label: t("cr.unconfirmedProfit"), value: fiat(unconfirmed, "USD") });

  return (
    <div className={cn("overflow-hidden rounded-[3px] border border-dash-line bg-white", className)}>
      <div className="flex items-start justify-between gap-3 bg-dash-navy px-4 py-3">
        <p className="text-[13px] font-bold uppercase tracking-[0.16em] text-white">IBID-CORP</p>
        <div className="text-right">
          <p className="text-[10px] text-white/75">{t("cr.pdfStatement")}</p>
          <p className="mt-0.5 font-mono text-[9.5px] text-white/45">
            {record.public_id || String(record.id || "").slice(-6)}
          </p>
        </div>
      </div>
      <div className="h-[2px] bg-dash-red" />

      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 px-4 py-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.14em] text-navy/35">{label}</p>
            <p className="mt-0.5 truncate text-[11px] text-navy">{value}</p>
          </div>
        ))}
      </div>

      {(banks.length > 0 || exchanges.length > 0) && (
        <div className="space-y-1 border-t border-dash-line px-4 py-2.5">
          <p className="text-[8.5px] font-semibold uppercase tracking-[0.14em] text-navy/35">
            {t("cr.connectedAccounts")}
          </p>
          {banks.length > 0 && (
            <p className="text-[11px] leading-relaxed text-navy">
              <span className="text-navy/45">{t("cr.acct.bank")}: </span>
              {banks.join(", ")}
            </p>
          )}
          {exchanges.length > 0 && (
            <p className="text-[11px] leading-relaxed text-navy">
              <span className="text-navy/45">{t("cr.acct.exchange")}: </span>
              {exchanges.join(", ")}
            </p>
          )}
        </div>
      )}

      <div
        className={cn(
          "grid grid-cols-1 gap-2 px-4 pb-3",
          cards.length > 3 ? "sm:grid-cols-4" : "sm:grid-cols-3",
        )}
      >
        {cards.map((card) => (
          <div key={card.label} className="rounded-[3px] border border-dash-line bg-dash-bg/60 px-2.5 py-2">
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.14em] text-navy/35">{card.label}</p>
            <p
              className={cn(
                "mt-1 text-[14px] font-semibold tabular-nums",
                card.tone === "profit" ? "text-emerald-700" : "text-navy",
              )}
            >
              {card.value}
            </p>
            {card.note && <p className="mt-0.5 font-mono text-[9.5px] text-navy/40">{card.note}</p>}
          </div>
        ))}
      </div>

      <div className="max-h-[300px] overflow-auto border-t border-dash-line">
        <table className="w-full min-w-[620px] border-collapse text-left">
          <thead className="sticky top-0 bg-[hsl(210_15%_94%)]">
            <tr>
              {[
                t("cr.colDate"),
                t("cr.colOperation"),
                t("cr.colPrice"),
                t("cr.colQuantity"),
                t("cr.colValue"),
                t("cr.colProfit"),
                t("cr.colBalance"),
              ].map(
                (header) => (
                  <th
                    key={header}
                    className="border-b border-dash-line px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-navy/40"
                  >
                    {header}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {ledger.map((row, index) => (
              <tr
                key={`${row.at}-${row.type}-${index}`}
                className={cn("border-b border-dash-line/60 last:border-0", index % 2 === 1 && "bg-dash-bg/40")}
              >
                <td className="whitespace-nowrap px-2.5 py-1.5 text-[10.5px] text-navy/55">{dayLabel(row.at)}</td>
                <td className="whitespace-nowrap px-2.5 py-1.5 text-[10.5px] font-medium text-navy">
                  {t(`cr.op.${row.type}`)}
                </td>
                <td className="whitespace-nowrap px-2.5 py-1.5 tabular-nums text-[10.5px] text-navy/70">
                  {fiat(row.price, "USD")}
                </td>
                <td className="whitespace-nowrap px-2.5 py-1.5 font-mono text-[10.5px] text-navy/70">
                  {tokenAmount(row.quantity, decimals)}
                </td>
                <td className="whitespace-nowrap px-2.5 py-1.5 tabular-nums text-[10.5px] text-navy/70">
                  {fiat(row.value, "USD")}
                </td>
                <td
                  className={cn(
                    "whitespace-nowrap px-2.5 py-1.5 tabular-nums text-[10.5px]",
                    row.profit > 0 ? "text-emerald-700" : "text-navy/35",
                  )}
                >
                  {row.profit > 0 ? fiat(row.profit, "USD") : "—"}
                </td>
                <td className="whitespace-nowrap px-2.5 py-1.5 tabular-nums text-[10.5px] font-medium text-navy">
                  {fiat(row.balance, "USD")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dash-line px-4 py-2.5">
        <p className="max-w-[380px] text-[9.5px] leading-relaxed text-navy/40">{t("cr.pdfNote")}</p>
        <button
          type="button"
          onClick={() => openTradingHistoryPdf(record, t).catch(() => {})}
          className="inline-flex items-center gap-1 rounded-[3px] border border-dash-line px-2 py-1 text-[10px] font-medium text-navy/60 transition hover:border-navy/30 hover:text-navy"
        >
          <FileText className="h-3 w-3" />
          {t("cr.pdfDownload")}
        </button>
      </div>
    </div>
  );
}