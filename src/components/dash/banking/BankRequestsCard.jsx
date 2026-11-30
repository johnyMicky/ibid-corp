import { Landmark } from "lucide-react";
import { Card, CardHeader, EmptyState, ErrorState, Loading, formatDate } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { countryName } from "@/lib/countries";
import { RequestBankDialog } from "@/components/dash/banking/RequestBankDialog";
import { cn } from "@/lib/utils";

const TONE = {
  searching: "border-amber-200 bg-amber-50 text-amber-700",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  declined: "border-red-200 bg-red-50 text-red-700",
};

function Detail({ label, value, mono = false }) {
  if (!value) return null;
  return (
    <div className="min-w-0">
      <dt className="text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/40">{label}</dt>
      <dd
        className={cn(
          "mt-0.5 truncate text-[11.5px] font-medium text-navy",
          mono ? "font-mono tracking-[0.02em]" : "tabular-nums",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

/** The crypto-friendly bank accounts the client applied for, and the details once opened. */
export function BankRequestsCard({ requests = [], isLoading, isError, onRetry, readOnly = false }) {
  const { t, language } = useI18n();

  return (
    <Card>
      <CardHeader
        title={t("bk.requestTitle")}
        subtitle={t("bk.requestSubtitle")}
        action={<RequestBankDialog readOnly={readOnly} />}
      />

      {isLoading && (
        <div className="p-5">
          <Loading rows={2} />
        </div>
      )}
      {isError && <ErrorState onRetry={onRetry} />}
      {!isLoading && !isError && requests.length === 0 && (
        <EmptyState icon={Landmark} title={t("bk.empty")} body={t("bk.emptyBody")} />
      )}

      {requests.length > 0 && (
        <ul className="divide-y divide-dash-line">
          {requests.map((row) => {
            const status = row.status || "searching";
            const approved = status === "approved";
            const meta = [
              row.reference,
              row.country ? countryName(row.country, language) : "",
              row.balance_range ? t(`bk.range_${row.balance_range}`) : "",
              row.created_date ? formatDate(row.created_date) : "",
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <li key={row.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[3px] border border-dash-line bg-surface">
                      <Landmark className="h-4 w-4 text-navy/40" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "truncate font-heading text-[15.5px] leading-tight",
                          approved && row.bank_name ? "text-navy" : "text-navy/55",
                        )}
                      >
                        {approved && row.bank_name ? row.bank_name : t("bk.searchingBank")}
                      </p>
                      <p className="mt-1 truncate text-[9.5px] font-medium uppercase tracking-[0.14em] text-navy/40">
                        {meta}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center rounded-[2px] border px-1.5 py-[2px] text-[9.5px] font-medium uppercase tracking-[0.08em]",
                      TONE[status] || TONE.searching,
                    )}
                  >
                    {t(`bk.status_${status}`)}
                  </span>
                </div>

                {approved ? (
                  <div className="mt-3 rounded-[3px] border border-dash-line bg-surface px-4 py-3 sm:ml-12">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-navy/40">
                      {t("bk.detailsTitle")}
                    </p>
                    <dl className="mt-2.5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
                      <Detail label={t("bk.accountHolder")} value={row.account_holder} />
                      <Detail label={t("bk.iban")} value={row.iban} mono />
                      <Detail label={t("bk.accountNumber")} value={row.account_number} mono />
                      <Detail label={t("bk.sortCode")} value={row.sort_code} mono />
                      <Detail label={t("bk.bic")} value={row.bic_swift} mono />
                      <Detail label={t("bk.currency")} value={row.currency} />
                    </dl>
                  </div>
                ) : (
                  <p className="mt-2 flex items-start gap-2 text-[10.5px] leading-relaxed text-navy/50 sm:ml-12">
                    <span
                      className={cn(
                        "mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full",
                        status === "declined" ? "bg-dash-red" : "animate-pulse bg-amber-500",
                      )}
                    />
                    {status === "declined" ? t("bk.declinedHint") : t("bk.searchingHint")}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}