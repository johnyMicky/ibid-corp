import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, FileText, Upload } from "lucide-react";
import { applicationClient } from "@/api/applicationClient";
import { useI18n } from "@/lib/i18n";
import { addDocument } from "@/lib/dash-fns";
import { Card, CardHeader, DemoBadge, EmptyState, Field, Select, StatusBadge, btn, formatDate, inputClass } from "./primitives";

const CATEGORIES = ["identity", "bank_statement", "transaction_record", "correspondence", "report", "other"];

export function DocumentList({ documents, loading, emptyLabel, onReview, reviewOptions }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState("");

  async function open(document) {
    if (!document.file_uri) return;
    setBusy(document.id);
    try {
      const { signed_url } = await applicationClient.integrations.Core.CreateFileSignedUrl({
        file_uri: document.file_uri,
        expires_in: 300,
      });
      window.open(signed_url, "_blank", "noopener");
    } finally {
      setBusy("");
    }
  }

  if (loading) return <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.loading")}</p>;
  if (!documents?.length) {
    return <EmptyState icon={FileText} title={t("dash.noDocuments")} body={t("c.secureNote")} />;
  }

  return (
    <ul className="divide-y divide-dash-line">
      {documents.map((document) => (
        <li key={document.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[3px] bg-navy/5">
            <FileText className="h-3.5 w-3.5 text-navy/45" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-navy">
              <span className="truncate">{document.name}</span>
              {document.is_demo && <DemoBadge />}
            </p>
            <p className="mt-0.5 text-[10.5px] text-navy/45">
              {t(`st.doc.${document.review_status || "uploaded"}`)} · {t(`dash.docCategory`)}:{" "}
              {String(document.category || "other").replace(/_/g, " ")} · {formatDate(document.created_date)} ·{" "}
              {document.uploaded_by_email}
            </p>
            {document.reviewer_note && (
              <p className="mt-1 text-[10.5px] italic text-navy/50">{document.reviewer_note}</p>
            )}
          </div>
          <StatusBadge namespace="doc" value={document.review_status} />
          {reviewOptions && onReview && (
            <select
              value={document.review_status || "uploaded"}
              onChange={(event) => onReview(document, event.target.value)}
              className={`${inputClass} h-8 w-auto text-[11px]`}
            >
              {reviewOptions.map((option) => (
                <option key={option} value={option}>
                  {t(`st.doc.${option}`)}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => open(document)}
            disabled={busy === document.id || !document.file_uri}
            className={btn.small}
          >
            <Download className="h-3 w-3" />
            {t("dash.download")}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function DocumentUploader({ cases, defaultCaseId }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const createDocument = useServerFn(addDocument);
  const [caseId, setCaseId] = useState(defaultCaseId || cases?.[0]?.id || "");
  const [category, setCategory] = useState("bank_statement");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      setProgress("uploading");
      const { file_uri } = await applicationClient.integrations.Core.UploadPrivateFile({ file });
      return createDocument({
        data: { caseId, name: file.name, category, file_uri, size: file.size, mime: file.type },
      });
    },
    onSuccess: () => {
      setFile(null);
      setError("");
      setProgress("done");
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: ["case"] });
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
      setTimeout(() => setProgress(""), 2500);
    },
    onError: (err) => {
      setProgress("");
      setError(err?.message || t("dash.uploadFailed"));
    },
  });

  if (!cases?.length) return null;

  return (
    <Card>
      <CardHeader title={t("dash.uploadDocument")} subtitle={t("c.secureNote")} />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!file || !caseId) return;
          mutation.mutate();
        }}
        className="grid gap-3 p-5 sm:grid-cols-3"
      >
        {!defaultCaseId && (
          <Field label={t("dash.selectCase")}>
            <Select value={caseId} onChange={(event) => setCaseId(event.target.value)}>
              {cases.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.reference}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label={t("dash.docCategory")}>
          <Select value={category} onChange={(event) => setCategory(event.target.value)}>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item.replace(/_/g, " ")}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("dash.chooseFile")}>
          <input
            type="file"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
            className="block w-full text-[11.5px] text-navy/60 file:mr-2 file:rounded-[3px] file:border file:border-dash-line file:bg-white file:px-2.5 file:py-1.5 file:text-[11px]"
          />
        </Field>
        <div className="flex items-end">
          <button type="submit" disabled={!file || mutation.isPending} className={btn.primary}>
            <Upload className="h-3.5 w-3.5" />
            {mutation.isPending ? t("dash.uploading") : t("dash.upload")}
          </button>
        </div>
        {error && <p className="text-[11px] text-dash-red sm:col-span-3">{error}</p>}
        {progress === "done" && <p className="text-[11px] text-emerald-700 sm:col-span-3">{t("dash.uploadSuccess")}</p>}
      </form>
    </Card>
  );
}