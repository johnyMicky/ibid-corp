import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronRight, FolderPlus } from "lucide-react";
import { createCase, listClientOptions } from "@/lib/admin-fns";
import { listCases } from "@/lib/dash-fns";
import { useI18n } from "@/lib/i18n";
import { DemoBadge, Field, Input, PageHeader, ProgressBar, Select, StatusBadge, Textarea, btn, formatDate } from "@/components/dash/primitives";
import { FilterSelect, Pagination, TableShell, Toolbar } from "@/components/dash/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const STATUSES = [
  "new",
  "assessment",
  "awaiting_documents",
  "document_review",
  "investigation",
  "tracing",
  "report_preparation",
  "completed",
  "closed",
];

export const Route = createFileRoute("/_authed/admin/cases/")({
  head: () => ({ meta: [{ title: "Cases — IBID-CORP" }] }),
  component: CasesPage,
});

function CasesPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fetchCases = useServerFn(listCases);
  const fetchOptions = useServerFn(listClientOptions);
  const create = useServerFn(createCase);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    client_email: "",
    client_name: "",
    title: "",
    description: "",
    country: "",
    platform: "Claim",
    agent_email: "",
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["cases", q, status, page],
    queryFn: () => fetchCases({ data: { q, status, page } }),
  });
  const options = useQuery({ queryKey: ["client-options"], queryFn: () => fetchOptions({ data: {} }) });

  const mutation = useMutation({
    mutationFn: () => create({ data: form }),
    onSuccess: () => {
      toast.success(t("dash.caseCreated"));
      queryClient.invalidateQueries({ queryKey: ["cases"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      setOpen(false);
      setForm({ client_email: "", client_name: "", title: "", description: "", country: "", platform: "Claim", agent_email: "" });
    },
    onError: (err) => setError(err?.message || t("dash.errorGeneric")),
  });

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.staffArea")}
        title={t("dash.cases")}
        subtitle={t("a.subtitle")}
        actions={
          <button type="button" onClick={() => setOpen(true)} className={btn.primary}>
            <FolderPlus className="h-3.5 w-3.5" />
            {t("dash.create")}
          </button>
        }
      />

      <TableShell
        headers={[t("dash.reference"), t("dash.client"), t("dash.status"), t("dash.progress"), t("dash.agent"), t("dash.updated"), ""]}
        loading={isLoading}
        isEmpty={!isLoading && (isError || data?.items?.length === 0)}
        empty={t("dash.noCases")}
        footer={<Pagination page={data?.page || 1} total={data?.total || 1} onPage={setPage} />}
      >
        {data?.items?.map((record) => (
          <tr key={record.id} className="border-b border-dash-line last:border-b-0 hover:bg-dash-bg/60">
            <td className="px-4 py-3">
              <Link
                to="/admin/cases/$caseId"
                params={{ caseId: record.id }}
                className="flex items-center gap-1.5 text-[12px] font-medium text-navy hover:text-dash-red"
              >
                <span className="min-w-0">
                  <span className="block truncate">{record.reference}</span>
                  <span className="block truncate text-[10.5px] font-normal text-navy/45">
                    {record.title || record.platform}
                  </span>
                </span>
                {record.is_demo && <DemoBadge />}
              </Link>
            </td>
            <td className="px-4 py-3 text-[11px] text-navy/60">{record.client_name || record.client_email}</td>
            <td className="px-4 py-3"><StatusBadge namespace="case" value={record.status} /></td>
            <td className="px-4 py-3">
              <div className="w-[100px]">
                <ProgressBar value={record.progress} />
              </div>
            </td>
            <td className="px-4 py-3 text-[11px] text-navy/60">{record.agent || "—"}</td>
            <td className="px-4 py-3 text-[10.5px] text-navy/45">{formatDate(record.updated_date)}</td>
            <td className="px-4 py-3 text-right">
              <Link to="/admin/cases/$caseId" params={{ caseId: record.id }}>
                <ChevronRight className="ml-auto h-3.5 w-3.5 text-navy/25" />
              </Link>
            </td>
          </tr>
        ))}
      </TableShell>

      <div className="mt-3">
        <div className="rounded-[4px] border border-dash-line bg-white">
          <Toolbar search={q} onSearch={(value) => { setQ(value); setPage(1); }}>
            <FilterSelect
              value={status}
              onChange={(value) => { setStatus(value); setPage(1); }}
              allLabel={t("dash.allStatuses")}
              options={STATUSES.map((item) => ({ value: item, label: t(`st.case.${item}`) }))}
            />
          </Toolbar>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[88vh] max-w-[560px] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading text-[20px] text-navy">{t("dash.create")}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!form.client_email) return setError(t("dash.selectClient"));
              if (!form.title.trim()) return setError(t("dash.requiredField"));
              setError("");
              mutation.mutate();
            }}
            className="space-y-3"
          >
            <Field label={t("dash.client")} required>
              <Select
                value={form.client_email}
                onChange={(event) => {
                  const client = (options.data?.clients || []).find((item) => item.email === event.target.value);
                  setForm({ ...form, client_email: event.target.value, client_name: client?.name || "" });
                }}
              >
                <option value="">{t("dash.selectClient")}</option>
                {(options.data?.clients || []).map((client) => (
                  <option key={client.email} value={client.email}>{client.name}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("dash.caseTitle")} required>
              <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
            </Field>
            <Field label={t("dash.description")}>
              <Textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("dash.country")}>
                <Input value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} />
              </Field>
              <Field label={t("dash.assignedAgent")}>
                <Select value={form.agent_email} onChange={(event) => setForm({ ...form, agent_email: event.target.value })}>
                  <option value="">—</option>
                  {(options.data?.staff || []).map((member) => (
                    <option key={member.email} value={member.email}>{member.name}</option>
                  ))}
                </Select>
              </Field>
            </div>
            {error && <p className="text-[11px] text-dash-red">{error}</p>}
            <button type="submit" disabled={mutation.isPending} className={`${btn.primary} w-full`}>
              {mutation.isPending ? t("dash.saving") : t("dash.create")}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}