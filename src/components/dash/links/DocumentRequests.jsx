import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, FileText } from "lucide-react";
import { listDocumentRequests, listLinkedAccounts, requestDocument } from "@/lib/link-fns";
import { useI18n } from "@/lib/i18n";
import {
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Loading,
  Select,
  Spinner,
  btn,
  formatDate,
  money,
} from "../primitives";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const CURRENCIES = ["GBP", "EUR", "USD", "CHF", "CAD", "AUD", "AED", "SGD"];

/** Insurance certificates and source of funds statements, built from the file. */
export function DocumentRequests() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const listRequests = useServerFn(listDocumentRequests);
  const listAccounts = useServerFn(listLinkedAccounts);
  const request = useServerFn(requestDocument);

  const [type, setType] = useState("source_of_funds");
  const [accountId, setAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("");
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState(null);

  const accountsQuery = useQuery({ queryKey: ["linked-accounts"], queryFn: () => listAccounts({ data: {} }) });
  const requestsQuery = useQuery({ queryKey: ["document-requests"], queryFn: () => listRequests({ data: {} }) });

  const accounts = accountsQuery.data?.items || [];
  const selected = accounts.find((row) => row.id === accountId) || accounts[0] || null;
  const code = currency || selected?.currency || "GBP";
  const amountNumber = Number(amount);
  const canSubmit = Boolean(selected) && Number.isFinite(amountNumber) && amountNumber > 0 && !busy;

  const submit = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const saved = await request({
        data: { type, linkedAccountId: selected.id, amount: amountNumber, currency: code },
      });
      await queryClient.invalidateQueries({ queryKey: ["document-requests"] });
      setAmount("");
      setViewing(saved);
    } finally {
      setBusy(false);
    }
  };

  const download = async (record) => {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const lines = doc.splitTextToSize(record.body || "", 500);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(record.title || "Document", 48, 56);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    let y = 82;
    lines.forEach((line) => {
      if (y > 780) {
        doc.addPage();
        y = 56;
      }
      doc.text(line, 48, y);
      y += 13;
    });
    doc.save(`${record.reference || "document"}.pdf`);
  };

  const requests = requestsQuery.data?.items || [];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title={t("lk.requestsTitle")} subtitle={t("lk.requestsSub")} />
        <div className="space-y-3 p-5">
          {accounts.length === 0 && (
            <p className="rounded-[3px] border border-dashed border-dash-line px-3 py-2 text-[11px] text-navy/45">
              {t("lk.noAccounts")}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={t("lk.typeLabel")}>
              <Select value={type} onChange={(event) => setType(event.target.value)}>
                <option value="source_of_funds">{t("lk.typeSource")}</option>
                <option value="insurance_certificate">{t("lk.typeInsurance")}</option>
              </Select>
            </Field>
            <Field label={t("lk.accountLabel")}>
              <Select
                value={selected?.id || ""}
                onChange={(event) => setAccountId(event.target.value)}
                disabled={accounts.length === 0}
              >
                {accounts.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.institution}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("lk.amountLabel")}>
              <Input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
              />
            </Field>
            <Field label={t("lk.currencyLabel")}>
              <Select value={code} onChange={(event) => setCurrency(event.target.value)}>
                {CURRENCIES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button type="button" disabled={!canSubmit} onClick={submit} className={btn.primary}>
              {busy ? <Spinner /> : <FileText className="h-3.5 w-3.5" />}
              {busy ? t("lk.requesting") : t("lk.requestCta")}
            </button>
            <span className="text-[10.5px] text-navy/40">{t("lk.generatedNote")}</span>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title={t("lk.requestsTitle")} subtitle={`${requests.length}`} />
        {requestsQuery.isLoading && (
          <div className="p-5">
            <Loading rows={2} />
          </div>
        )}
        {requestsQuery.isError && <ErrorState onRetry={() => requestsQuery.refetch()} />}
        {!requestsQuery.isLoading && !requestsQuery.isError && requests.length === 0 && (
          <EmptyState icon={FileText} title={t("lk.noRequests")} />
        )}
        {requests.length > 0 && (
          <ul className="divide-y divide-dash-line">
            {requests.map((record) => (
              <li key={record.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium text-navy">{record.title}</p>
                  <p className="text-[10.5px] text-navy/45">
                    {record.reference} · {record.scope_name} · {formatDate(record.issued_at || record.requested_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[12px] tabular-nums text-navy">
                    {money(record.amount, record.currency || "GBP")}
                  </span>
                  <button type="button" onClick={() => setViewing(record)} className={btn.small}>
                    {t("lk.view")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Dialog open={Boolean(viewing)} onOpenChange={(next) => !next && setViewing(null)}>
        <DialogContent className="max-w-[640px]">
          <DialogHeader>
            <DialogTitle className="font-heading text-[19px] font-normal text-navy">
              {viewing?.title}
            </DialogTitle>
          </DialogHeader>
          <pre className="max-h-[52vh] overflow-y-auto whitespace-pre-wrap rounded-[3px] border border-dash-line bg-dash-bg/60 p-4 font-body text-[11.5px] leading-relaxed text-navy/75">
            {viewing?.body}
          </pre>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] text-navy/40">{viewing?.reference}</span>
            <div className="flex gap-2">
              <button type="button" onClick={() => setViewing(null)} className={btn.ghost}>
                {t("lk.close")}
              </button>
              <button type="button" onClick={() => download(viewing)} className={btn.primary}>
                <Download className="h-3.5 w-3.5" />
                {t("lk.download")}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}