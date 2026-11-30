import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Building2, Plus, Trash2 } from "lucide-react";
import { deleteBranch, listBranches, saveBranch } from "@/lib/admin-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, EmptyState, Field, Input, PageHeader, Select, StatusBadge, btn } from "@/components/dash/primitives";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const EMPTY = { id: "", name: "", city: "", country: "", address: "", phone: "", email: "", status: "active" };

export const Route = createFileRoute("/_authed/admin/branches")({
  head: () => ({ meta: [{ title: "Branches — IBID-CORP" }] }),
  component: BranchesPage,
});

function BranchesPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fetchBranches = useServerFn(listBranches);
  const save = useServerFn(saveBranch);
  const remove = useServerFn(deleteBranch);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [confirmId, setConfirmId] = useState("");

  const { data = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["branches"],
    queryFn: () => fetchBranches({ data: {} }),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["branches"] });

  const mutation = useMutation({
    mutationFn: () => save({ data: form.id ? form : { ...form, id: undefined } }),
    onSuccess: () => {
      invalidate();
      toast.success(t("dash.savedChanges"));
      setOpen(false);
      setForm(EMPTY);
    },
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  const deletion = useMutation({
    mutationFn: (id) => remove({ data: { id } }),
    onSuccess: () => {
      invalidate();
      setConfirmId("");
      toast.success(t("dash.saved"));
    },
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.staffArea")}
        title={t("dash.branches")}
        subtitle={t("a.branchesHint")}
        actions={
          <button type="button" onClick={() => { setForm(EMPTY); setOpen(true); }} className={btn.primary}>
            <Plus className="h-3.5 w-3.5" />
            {t("dash.addBranch")}
          </button>
        }
      />

      <Card>
        <CardHeader title={t("dash.branches")} subtitle={`${data.length}`} />
        {isLoading && <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.loading")}</p>}
        {isError && <p className="px-5 py-6 text-[11.5px] text-dash-red">{t("dash.error")}</p>}
        {!isLoading && !isError && data.length === 0 && (
          <EmptyState icon={Building2} title={t("dash.empty")} body={t("a.branchesHint")} />
        )}
        <ul className="divide-y divide-dash-line">
          {data.map((branch) => (
            <li key={branch.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-medium text-navy">{branch.name}</p>
                <p className="text-[10.5px] text-navy/45">
                  {[branch.city, branch.country, branch.address].filter(Boolean).join(" · ")}
                </p>
                <p className="text-[10px] text-navy/40">
                  {[branch.phone, branch.email].filter(Boolean).join(" · ")}
                </p>
              </div>
              <StatusBadge namespace="acct" value={branch.status || "active"} />
              <button
                type="button"
                onClick={() => { setForm({ ...EMPTY, ...branch, id: branch.id }); setOpen(true); }}
                className={btn.small}
              >
                {t("dash.edit")}
              </button>
              {confirmId === branch.id ? (
                <button
                  type="button"
                  onClick={() => deletion.mutate(branch.id)}
                  className="inline-flex h-8 items-center rounded-[3px] bg-dash-red px-2.5 text-[11px] text-white"
                >
                  {t("dash.confirmDelete") || "Confirm"}
                </button>
              ) : (
                <button type="button" onClick={() => setConfirmId(branch.id)} className={btn.small}>
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="font-heading text-[20px] text-navy">
              {form.id ? t("dash.edit") : t("dash.addBranch")}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!form.name.trim() || !form.city.trim()) return toast.error(t("dash.requiredField"));
              mutation.mutate();
            }}
            className="grid gap-3 sm:grid-cols-2"
          >
            <Field label={t("dash.name")} required>
              <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            </Field>
            <Field label={t("dash.country")}>
              <Input value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} />
            </Field>
            <Field label={t("dash.city") || "City"} required>
              <Input value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} required />
            </Field>
            <Field label={t("dash.address")}>
              <Input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
            </Field>
            <Field label={t("dash.phone")}>
              <Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
            </Field>
            <Field label={t("dash.email")}>
              <Input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </Field>
            <Field label={t("dash.status")}>
              <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option value="active">{t("dash.statusActive")}</option>
                <option value="planned">{t("st.acct.planned")}</option>
              </Select>
            </Field>
            <div className="flex items-end gap-2">
              <button type="submit" disabled={mutation.isPending} className={btn.primary}>
                {mutation.isPending ? t("dash.saving") : t("dash.save")}
              </button>
              <button type="button" onClick={() => setOpen(false)} className={btn.ghost}>
                {t("dash.cancel")}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}