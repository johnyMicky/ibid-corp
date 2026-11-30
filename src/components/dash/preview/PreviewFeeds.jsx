import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { ActivityFeed, Card, CardHeader, StatusBadge, formatDate, formatDateTime } from "../primitives";

/** The lists the client sees in their portal: cases, documents, messages, notifications, history. */
export function PreviewFeeds({ cases, documents, messages, notifications, activity, readOnly = false }) {
  const { t } = useI18n();

  const caseRow = (record) => (
    <>
      <span className="min-w-0">
        <span className="block truncate text-[12px] font-medium text-navy">
          {record.reference} · {record.title || record.platform}
        </span>
        <span className="block text-[10.5px] text-navy/45">
          {record.agent || "—"} · {formatDate(record.updated_date)}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-3">
        <StatusBadge namespace="case" value={record.status} />
      </span>
    </>
  );

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <Card className="lg:col-span-2">
        <CardHeader title={t("dash.cases")} subtitle={`${cases.length}`} />
        {cases.length === 0 ? (
          <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.noCases")}</p>
        ) : (
          <ul className="divide-y divide-dash-line">
            {cases.map((record) => (
              <li key={record.id}>
                {readOnly ? (
                  <div className="flex items-center justify-between gap-3 px-5 py-3">{caseRow(record)}</div>
                ) : (
                  <Link
                    to="/admin/cases/$caseId"
                    params={{ caseId: record.id }}
                    className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-dash-bg/60"
                  >
                    {caseRow(record)}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title={t("dash.documents")} subtitle={`${documents.length}`} />
        {documents.length === 0 ? (
          <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.noDocuments")}</p>
        ) : (
          <ul className="divide-y divide-dash-line">
            {documents.map((record) => (
              <li key={record.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-[11.5px] text-navy">{record.name}</span>
                  <span className="block text-[10px] text-navy/40">
                    {record.category} · {formatDate(record.created_date)}
                  </span>
                </span>
                <StatusBadge namespace="doc" value={record.review_status} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title={t("pv.recentMessages")} subtitle={`${messages.length}`} />
        {messages.length === 0 ? (
          <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.noMessages")}</p>
        ) : (
          <ul className="divide-y divide-dash-line">
            {messages.map((record) => (
              <li key={record.id} className="px-5 py-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate text-[11.5px] font-medium text-navy">
                    {record.sender_name || record.sender_email}
                  </span>
                  <span className="shrink-0 text-[10px] text-navy/40">{formatDateTime(record.created_date)}</span>
                </div>
                <p className="mt-0.5 text-[9.5px] uppercase tracking-[0.1em] text-navy/35">
                  {record.sender_role === "staff" ? t("dash.staffArea") : t("dash.clientArea")}
                  {record.case_reference ? ` · ${record.case_reference}` : ""}
                </p>
                <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-navy/60">{record.body}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title={t("pv.latestNotifications")} />
        {notifications.length === 0 ? (
          <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.noNotifications")}</p>
        ) : (
          <ul className="divide-y divide-dash-line">
            {notifications.map((record) => (
              <li key={record.id} className="px-5 py-3">
                <div className="flex items-center gap-2">
                  <span className="min-w-0 truncate text-[11.5px] font-medium text-navy">{record.title}</span>
                  {!record.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-dash-red" />}
                </div>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-navy/50">{record.body}</p>
                <p className="mt-0.5 text-[9.5px] text-navy/35">{formatDateTime(record.created_date)}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {activity?.length ? (
        <Card>
          <CardHeader title={t("dash.activity")} />
          <ActivityFeed items={activity} emptyLabel={t("dash.noActivity")} />
        </Card>
      ) : null}
    </div>
  );
}