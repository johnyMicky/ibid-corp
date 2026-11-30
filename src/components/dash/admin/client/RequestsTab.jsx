import { Card, CardHeader, formatDate } from "@/components/dash/primitives";
import { cn } from "@/lib/utils";

const KIND_KEY = {
  account: "dash.reqAccount",
  bank: "dash.reqBank",
  exchange: "dash.reqExchange",
  fiat: "dash.reqFiat",
  document: "dash.reqDocument",
};

const TONE = {
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  issued: "border-emerald-200 bg-emerald-50 text-emerald-700",
  declined: "border-red-200 bg-red-50 text-red-700",
};

export function RequestsTab({ t, requests }) {
  return (
    <Card>
      <CardHeader title={t("dash.tabRequests")} subtitle={`${requests.length}`} />
      {!requests.length ? (
        <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.reqEmpty")}</p>
      ) : (
        <ul className="divide-y divide-dash-line">
          {requests.map((request) => (
            <li
              key={`${request.kind}-${request.id}`}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
            >
              <span className="min-w-0">
                <span className="block truncate text-[12px] font-medium text-navy">
                  {t(KIND_KEY[request.kind] || "dash.tabRequests")} · {request.title || "—"}
                </span>
                <span className="block text-[10.5px] text-navy/45">
                  {request.reference || "—"} · {formatDate(request.date)}
                </span>
              </span>
              <span
                className={cn(
                  "rounded-[2px] border px-1.5 py-[2px] text-[9.5px] font-medium uppercase tracking-[0.08em]",
                  TONE[request.status] || "border-amber-200 bg-amber-50 text-amber-700",
                )}
              >
                {String(request.status || "—").replace(/_/g, " ")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}