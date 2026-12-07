import { ClientAddressPanel } from "@/components/dash/crypto/ClientAddressPanel";
import { Card, CardHeader, StatusBadge, formatDate } from "@/components/dash/primitives";

export function DocumentTab({ t, documents, addresses, cases, clientEmail }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title={t("dash.documents")} subtitle={`${documents.length}`} />
        {!documents.length ? (
          <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.noDocuments")}</p>
        ) : (
          <ul className="divide-y divide-dash-line">
            {documents.map((document) => (
              <li key={document.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-[11.5px] text-navy">{document.name}</span>
                  <span className="block text-[10px] text-navy/40">
                    {document.category} · {formatDate(document.created_date)}
                  </span>
                </span>
                <StatusBadge namespace="doc" value={document.review_status} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ClientAddressPanel clientEmail={clientEmail} cases={cases} addresses={addresses} />
    </div>
  );
}