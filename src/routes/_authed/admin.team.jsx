import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus, Trash2, UsersRound } from "lucide-react";
import { deleteTeamMember, listTeam, saveTeamMember } from "@/lib/admin-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, EmptyState, Field, Input, PageHeader, Select, StatusBadge, Textarea, btn } from "@/components/dash/primitives";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const EMPTY = { id: "", name: "", title: "", bio: "", email: "", photo_url: "", status: "active" };

export const Route = createFileRoute("/_authed/admin/team")({
  head: () => ({ meta: [{ title: "Team members — IBID-CORP" }] }),
  component: TeamPage,
});

function TeamPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fetchTeam = useServerFn(listTeam);
  const save = useServerFn(saveTeamMember);
  const remove = useServerFn(deleteTeamMember);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [confirmId, setConfirmId] = useState("");

  const { data = [], isLoading, isError } = useQuery({
    queryKey: ["team"],
    queryFn: () => fetchTeam({ data: {} }),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["team"] });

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
        title={t("dash.team")}
        subtitle={t("a.teamHint")}
        actions={
          <button type="button" onClick={() => { setForm(EMPTY); setOpen(true); }} className={btn.primary}>
            <Plus className="h-3.5 w-3.5" />
            {t("dash.addMember")}
          </button>
        }
      />

      <Card>
        <CardHeader title={t("dash.team")} subtitle={`${data.length}`} />
        {isLoading && <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.loading")}</p>}
        {isError && <p className="px-5 py-6 text-[11.5px] text-dash-red">{t("dash.error")}</p>}
        {!isLoading && !isError && data.length === 0 && (
          <EmptyState icon={UsersRound} title={t("dash.empty")} body={t("a.teamHint")} />
        )}
        <ul className="divide-y divide-dash-line">
          {data.map((member) => (
            <li key={member.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-medium text-navy">{member.name}</p>
                <p className="text-[10.5px] text-navy/45">{member.title}</p>
                {member.bio && <p className="mt-0.5 line-clamp-2 text-[10px] text-navy/40">{member.bio}</p>}
              </div>
              <StatusBadge namespace="acct" value={member.status === "hidden" ? "hidden" : "active"} />
              <button
                type="button"
                onClick={() => { setForm({ ...EMPTY, ...member, id: member.id }); setOpen(true); }}
                className={btn.small}
              >
                {t("dash.edit")}
              </button>
              {confirmId === member.id ? (
                <button
                  type="button"
                  onClick={() => deletion.mutate(member.id)}
                  className="inline-flex h-8 items-center rounded-[3px] bg-dash-red px-2.5 text-[11px] text-white"
                >
                  {t("dash.confirmDelete")}
                </button>
              ) : (
                <button type="button" onClick={() => setConfirmId(member.id)} className={btn.small}>
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[88vh] max-w-[520px] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading text-[20px] text-navy">
              {form.id ? t("dash.edit") : t("dash.addMember")}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!form.name.trim() || !form.title.trim()) return toast.error(t("dash.requiredField"));
              mutation.mutate();
            }}
            className="grid gap-3 sm:grid-cols-2"
          >
            <Field label={t("dash.name")} required>
              <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            </Field>
            <Field label={t("dash.title")} required>
              <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
            </Field>
            <Field label={t("dash.email")}>
              <Input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </Field>
            <Field label="Photo URL">
              <Input value={form.photo_url} onChange={(event) => setForm({ ...form, photo_url: event.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <Field label={t("dash.description")}>
                <Textarea value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} />
              </Field>
            </div>
            <Field label={t("dash.status")}>
              <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option value="active">{t("dash.statusActive")}</option>
                <option value="hidden">{t("st.acct.hidden")}</option>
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