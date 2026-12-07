import { createFileRoute } from "@tanstack/react-router";
import { ClientPreviewShell } from "@/components/dash/ClientPreviewShell";
import { SubmissionsForm } from "@/components/dash/SubmissionsForm";
import { Card, CardHeader, EmptyState, ErrorState, Loading, PageHeader, formatDate } from "@/components/dash/primitives";
import { DocumentList } from "@/components/dash/documents";
import { TradingHistoryCard } from "@/components/dash/preview/TradingHistoryCard";
import { ClientDetailsCard } from "@/components/dash/preview/ClientDetailsCard";
import { ClientCaseLedger } from "@/components/dash/crypto/ClientCaseLedger";
import { IllustrativeScenarios } from "@/components/dash/crypto/IllustrativeScenarios";
import { caseTotals, periodOf } from "@/lib/case-totals";
import { useI18n } from "@/lib/i18n";
import useClientPreview, { validatePreviewSearch } from "@/hooks/useClientPreview";

export const Route = createFileRoute("/_authed/client-preview_/$section")({
  validateSearch: validatePreviewSearch,
  component: PreviewSection,
});

const titles = {
  "crypto-history": "lk.navTransactions",
  cases: "dash.myCases",
  documents: "dash.documents",
  messages: "dash.messages",
  submissions: "submissions.title",
  profile: "dash.profile",
};

function PreviewSection() {
  const { section } = Route.useParams();
  const { t } = useI18n();
  const preview = useClientPreview();
  const data = preview.data;
  const title = Object.hasOwn(titles, section) ? titles[section] : undefined;
  return (
    <ClientPreviewShell profile={data?.profile}>
      {section !== "submissions" && <PageHeader title={t(title || "dash.overview")} />}
      {preview.isLoading && <Loading rows={4} />}
      {preview.isError && <Card><ErrorState onRetry={() => preview.refetch()} /></Card>}
      {(!title || (!preview.isLoading && !preview.isError && !data)) && <EmptyState title={t("pv.noDemoClient")} />}
      {title && data && <Section section={section} data={data} t={t} />}
    </ClientPreviewShell>
  );
}

function Section({ section, data, t }) {
  switch (section) {
    case "crypto-history":
      return <TradingHistoryCard records={data.crypto} currency={data.profile.preferred_currency || "USD"} />;
    case "cases": {
      const cases = data.cases.map((matter) => {
        const records = data.crypto.filter((record) => record.case_id === matter.id);
        return {
          ...matter,
          period: periodOf(records),
          totals: caseTotals(records),
          records,
        };
      });
      return <div className="space-y-4">
        <ClientCaseLedger readOnly ledger={{ cases, totals: data.balances.totalsUsd }} />
        <IllustrativeScenarios scenarios={data.scenarios} />
      </div>;
    }
    case "documents":
      return <Card>
        <CardHeader title={t("dash.documents")} />
        <DocumentList documents={data.documents.filter((document) => document.client_visible !== false)} />
      </Card>;
    case "messages":
      return <Card>
        <CardHeader title={t("dash.messages")} />
        {!data.messages.length ? <EmptyState title={t("dash.messages")} /> : (
          <ul className="divide-y divide-dash-line">
            {data.messages.map((message) => <li key={message.id} className="space-y-1 px-5 py-3 text-sm">
              <p className="font-medium">{message.sender_name || message.sender_email} · {formatDate(message.created_date)}</p>
              <p className="whitespace-pre-wrap break-words">{message.body}</p>
            </li>)}
          </ul>
        )}
      </Card>;
    case "profile":
      return <ClientDetailsCard profile={data.profile} />;
    case "submissions":
      return <SubmissionsForm profile={data.profile} readOnly />;
  }
}
