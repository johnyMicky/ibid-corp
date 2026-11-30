import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { inviteUser, listStaff, saveStaffProfile, updateStaffRole } from "@/lib/admin-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, Field, Input, PageHeader, Select, StatusBadge, btn, formatDate } from "@/components/dash/primitives";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authed/admin/staff")({
  head: () => ({ meta: [{ title: "Staff management — IBID-CORP" }] }),
  component: StaffPage,
});

function StaffPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fetchStaff = useServerFn(listStaff);
  const changeRole = useServerFn(updateStaffRole);
  const invite = useServerFn(inviteUser);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ email: "", full_name: "", username: "", password: "", confirmPassword: "", role: "agent" });
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [details, setDetails] = useState({});

  const { data = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["staff"],
    queryFn: () => fetchStaff({ data: {} }),
  });

  const role = useMutation({
    mutationFn: (payload) => changeRole({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      toast.success(t("dash.savedChanges"));
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const create = useMutation({
    mutationFn: () => invite({ data: { ...form, confirmPassword: undefined } }),
    onSuccess: () => {
      toast.success(t("dash.invited", { email: form.email }));
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      setOpen(false);
      setForm({ email: "", full_name: "", username: "", password: "", confirmPassword: "", role: "agent" });
      setError("");
    },
    onError: (err) => setError(err?.message || t("dash.inviteFailed")),
  });

  const saveProfile = useServerFn(saveStaffProfile);

  const saveDetails = useMutation({
    mutationFn: (payload) => saveProfile({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      toast.success(t("dash.savedChanges"));
      setEditing(null);
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const openDetails = (member) => {
    setEditing(member);
    setDetails({
      full_name: member.full_name || "",
      phone: member.phone || "",
      personal_email: member.personal_email || "",
      whatsapp: member.whatsapp || "",
      fca_registration_number: member.fca_registration_number || "",
      fca_id: member.fca_id || "",
      linkedin_url: member.linkedin_url || "",
      profile_url: member.profile_url || "",
    });
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.staffArea")}
        title={t("dash.staff")}
        subtitle={t("a.staffHint")}
        actions={
          <button type="button" onClick={() => setOpen(true)} className={btn.primary}>
            <UserPlus className="h-3.5 w-3.5" />
            {t("um.addStaff")}
          </button>
        }
      />

      <Card>
        <CardHeader title={t("dash.staff")} subtitle={`${data.length}`} />
        {isLoading && <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.loading")}</p>}
        {isError && <p className="px-5 py-6 text-[11.5px] text-dash-red">{t("dash.error")}</p>}
        {!isLoading && !isError && data.length === 0 && (
          <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("a.noStaff")}</p>
        )}
        <ul className="divide-y divide-dash-line">
          {data.map((member) => (
            <li key={member.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-dash-navy text-[11px] font-semibold text-white">
                {String(member.full_name || member.user_email || "?").charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-medium text-navy">{member.full_name || member.user_email}</p>
                <p className="truncate text-[10.5px] text-navy/45">{member.user_email}</p>
              </div>
              <StatusBadge namespace="acct" value={member.status || "active"} />
              <span className="text-[10px] text-navy/35">{formatDate(member.created_date)}</span>
              {member.id !== "self" && (
                <button type="button" onClick={() => openDetails(member)} className={btn.small}>
                  {t("bk.agentDetails")}
                </button>
              )}
              <Select
                value={member.role}
                onChange={(event) => role.mutate({ id: member.id, role: event.target.value })}
                disabled={member.id === "self"}
                className="h-8 w-auto min-w-[150px] text-[11px]"
              >
                <option value="client">{t("role.client")}</option>
                <option value="agent">{t("role.agent")}</option>
                <option value="admin">{t("role.admin")}</option>
                <option value="super_admin">{t("role.super_admin")}</option>
              </Select>
            </li>
          ))}
        </ul>
      </Card>

      <p className="mt-3 text-[10.5px] leading-relaxed text-navy/45">{t("a.staffHint")}</p>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="font-heading text-[20px] text-navy">{t("um.addStaff")}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!form.email.trim() || !form.full_name.trim()) return setError(t("dash.requiredField"));
              if (form.password !== form.confirmPassword) return setError(t("um.passwordMismatch"));
              setError("");
              create.mutate();
            }}
            className="space-y-3"
          >
            <Field label={t("dash.name")}>
              <Input value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} />
            </Field>
            <Field label={t("dash.email")} required>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </Field>
            <Field label={t("um.username")} required>
              <Input value={form.username} required pattern="[A-Za-z0-9._-]{3,40}" autoComplete="off"
                onChange={(event) => setForm({ ...form, username: event.target.value })} />
            </Field>
            <Field label={t("auth.password")} required>
              <Input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })} />
            </Field>
            <Field label={t("um.confirmPassword")} required>
              <Input type="password" autoComplete="new-password" required value={form.confirmPassword}
                onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} />
            </Field>
            <Field label={t("dash.role")}>
              <Select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
                <option value="agent">{t("role.agent")}</option>
                <option value="admin">{t("role.admin")}</option>
                <option value="super_admin">{t("role.super_admin")}</option>
              </Select>
            </Field>
            {error && <p className="text-[11px] text-dash-red">{error}</p>}
            <button type="submit" disabled={create.isPending} className={`${btn.primary} w-full`}>
              {create.isPending ? t("dash.sending") : t("um.save")}
            </button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(value) => !value && setEditing(null)}>
        <DialogContent className="max-w-[560px]">
          <DialogHeader>
            <DialogTitle className="font-heading text-[20px] text-navy">
              {editing?.full_name || editing?.user_email}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              saveDetails.mutate({ id: editing.id, ...details });
            }}
            className="space-y-3"
          >
            <p className="rounded-[3px] bg-dash-bg px-3 py-2 text-[10.5px] leading-relaxed text-navy/50">
              {t("bk.agentDetailsHint")}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("dash.name")}>
                <Input
                  value={details.full_name || ""}
                  onChange={(event) => setDetails({ ...details, full_name: event.target.value })}
                />
              </Field>
              <Field label={t("cf.phone")}>
                <Input
                  value={details.phone || ""}
                  onChange={(event) => setDetails({ ...details, phone: event.target.value })}
                />
              </Field>
              <Field label={t("bk.agentPersonalEmail")}>
                <Input
                  type="email"
                  value={details.personal_email || ""}
                  onChange={(event) => setDetails({ ...details, personal_email: event.target.value })}
                />
              </Field>
              <Field label={t("bk.agentWhatsapp")}>
                <Input
                  placeholder="+44 7700 900000"
                  value={details.whatsapp || ""}
                  onChange={(event) => setDetails({ ...details, whatsapp: event.target.value })}
                />
              </Field>
              <Field label={t("bk.agentFca")}>
                <Input
                  value={details.fca_registration_number || ""}
                  onChange={(event) => setDetails({ ...details, fca_registration_number: event.target.value })}
                />
              </Field>
              <Field label={t("bk.agentFcaId")}>
                <Input
                  value={details.fca_id || ""}
                  onChange={(event) => setDetails({ ...details, fca_id: event.target.value })}
                />
              </Field>
              <Field label={t("bk.agentLinkedin")}>
                <Input
                  placeholder="linkedin.com/in/…"
                  value={details.linkedin_url || ""}
                  onChange={(event) => setDetails({ ...details, linkedin_url: event.target.value })}
                />
              </Field>
              <Field label={t("bk.agentProfileUrl")}>
                <Input
                  placeholder="https://…"
                  value={details.profile_url || ""}
                  onChange={(event) => setDetails({ ...details, profile_url: event.target.value })}
                />
              </Field>
            </div>
            <button type="submit" disabled={saveDetails.isPending} className={`${btn.primary} w-full`}>
              {t("dash.save")}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}