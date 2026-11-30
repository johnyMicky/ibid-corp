import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Field, Input, Select, btn } from "@/components/dash/primitives";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const EMPTY = { full_name: "", username: "", email: "", role: "client", status: "active", password: "", confirmPassword: "" };

export function UserFormDialog({ open, onOpenChange, initial, viewer, onSubmit, pending, error }) {
  const { t } = useI18n();
  const [form, setForm] = useState(EMPTY);
  const [localError, setLocalError] = useState("");
  const editing = Boolean(initial);
  const canGrantAdmin = Boolean(viewer?.isSuper || viewer?.isOwner);

  useEffect(() => {
    if (!open) return;
    setLocalError("");
    setForm(
      initial
        ? {
            full_name: initial.full_name || "",
            username: initial.username || "",
            email: initial.email,
            role: initial.role || "client",
            status: initial.status || "active",
          }
        : EMPTY,
    );
  }, [open, initial]);

  const set = (patch) => setForm((current) => ({ ...current, ...patch }));

  const submit = (event) => {
    event.preventDefault();
    if (!form.full_name.trim() || form.username.trim().length < 3 || !form.email.trim()) {
      setLocalError(t("um.required"));
      return;
    }
    setLocalError("");
    const { confirmPassword, ...payload } = form;
    if (!editing && confirmPassword !== payload.password) {
      setLocalError(t("um.passwordMismatch"));
      return;
    }
    onSubmit(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="font-heading text-[20px] text-navy">
            {editing ? t("um.editUser") : t("um.addUser")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          <Field label={t("um.fullName")} required>
            <Input value={form.full_name} onChange={(event) => set({ full_name: event.target.value })} />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("um.username")} required hint={t("um.usernameHint")}>
              <Input
                value={form.username}
                onChange={(event) => set({ username: event.target.value })}
                autoComplete="off"
              />
            </Field>
            <Field label={t("um.email")} required hint={editing ? t("um.emailLocked") : undefined}>
              <Input
                type="email"
                value={form.email}
                disabled={editing}
                onChange={(event) => set({ email: event.target.value })}
                autoComplete="off"
              />
            </Field>
          </div>

          {!editing && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("auth.password")} required>
                <Input type="password" autoComplete="new-password" minLength={12} maxLength={128} required
                  value={form.password} onChange={(event) => set({ password: event.target.value })} />
              </Field>
              <Field label={t("um.confirmPassword")} required>
                <Input type="password" autoComplete="new-password" minLength={12} maxLength={128} required
                  value={form.confirmPassword} onChange={(event) => set({ confirmPassword: event.target.value })} />
              </Field>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("um.role")} hint={canGrantAdmin ? undefined : t("um.roleLocked")}>
              <Select
                value={form.role}
                disabled={Boolean(initial?.is_self)}
                onChange={(event) => set({ role: event.target.value })}
              >
                <option value="client">{t("role.client")}</option>
                <option value="agent">{t("role.agent")}</option>
                <option value="admin" disabled={!canGrantAdmin}>
                  {t("role.admin")}
                </option>
                <option value="super_admin" disabled={!canGrantAdmin}>
                  {t("role.super_admin")}
                </option>
              </Select>
            </Field>
            <Field label={t("um.status")}>
              <Select
                value={form.status}
                disabled={Boolean(initial?.is_self)}
                onChange={(event) => set({ status: event.target.value })}
              >
                <option value="active">{t("um.active")}</option>
                <option value="suspended">{t("um.suspended")}</option>
              </Select>
            </Field>
          </div>

          {(localError || error) && <p className="text-[11px] text-dash-red">{localError || error}</p>}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button type="button" className={btn.ghost} onClick={() => onOpenChange(false)}>
              {t("um.cancel")}
            </button>
            <button type="submit" className={btn.primary} disabled={pending}>
              {t("um.save")}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}