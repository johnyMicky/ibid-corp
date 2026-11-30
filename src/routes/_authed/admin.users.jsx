import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import {
  createAppUser,
  deleteAppUser,
  listAppUsers,
  resetAppUserPassword,
  setAppUserStatus,
  updateAppUser,
} from "@/lib/user-admin-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, PageHeader, btn } from "@/components/dash/primitives";
import { Toolbar } from "@/components/dash/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UserTable } from "@/components/dash/admin/users/UserTable";
import { UserFormDialog } from "@/components/dash/admin/users/UserFormDialog";

export const Route = createFileRoute("/_authed/admin/users")({
  head: () => ({ meta: [{ title: "User management — IBID-CORP" }] }),
  component: UserManagementPage,
});

function UserManagementPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();

  const fetchUsers = useServerFn(listAppUsers);
  const create = useServerFn(createAppUser);
  const update = useServerFn(updateAppUser);
  const setStatus = useServerFn(setAppUserStatus);
  const resetPassword = useServerFn(resetAppUserPassword);

  const remove = useServerFn(deleteAppUser);

  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formError, setFormError] = useState("");
  const [resetting, setResetting] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirming, setConfirming] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["app-users"],
    queryFn: () => fetchUsers({ data: {} }),
  });

  const rows = data?.rows || [];
  const viewer = data?.viewer || null;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["app-users"] });
  const fail = (error) => toast.error(error?.message || t("dash.errorGeneric"));

  const createUser = useMutation({
    mutationFn: (payload) => create({ data: payload }),
    onSuccess: () => {
      toast.success(t("um.createdOk"));
      setDialogOpen(false);
      setFormError("");
      refresh();
    },
    onError: (error) => setFormError(error?.message || t("dash.errorGeneric")),
  });

  const updateUser = useMutation({
    mutationFn: (payload) => update({ data: payload }),
    onSuccess: () => {
      toast.success(t("um.updatedOk"));
      setDialogOpen(false);
      setFormError("");
      refresh();
    },
    onError: (error) => setFormError(error?.message || t("dash.errorGeneric")),
  });

  const statusChange = useMutation({
    mutationFn: (payload) => setStatus({ data: payload }),
    onSuccess: () => {
      toast.success(t("um.statusOk"));
      refresh();
    },
    onError: fail,
  });

  const sendReset = useMutation({
    mutationFn: (payload) => resetPassword({ data: payload }),
    onSuccess: () => { setResetting(null); setNewPassword(""); toast.success(t("um.passwordUpdated")); },
    onError: fail,
  });

  const deleteUser = useMutation({
    mutationFn: (payload) => remove({ data: payload }),
    onSuccess: () => {
      toast.success(t("um.deletedOk"));
      setConfirming(null);
      refresh();
    },
    onError: fail,
  });

  const busy =
    statusChange.isPending || sendReset.isPending || deleteUser.isPending;

  const openCreate = () => {
    setEditing(null);
    setFormError("");
    setDialogOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setFormError("");
    setDialogOpen(true);
  };

  const submit = (form) => {
    if (editing) updateUser.mutate({ email: editing.email, ...form });
    else createUser.mutate(form);
  };

  const filtered = rows.filter((row) => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return [row.full_name, row.username, row.email].some((value) =>
      String(value || "").toLowerCase().includes(term),
    );
  });

  return (
    <div>
      <PageHeader
        eyebrow={t("role.admin")}
        title={t("um.title")}
        subtitle={t("um.subtitle")}
        actions={
          <button type="button" className={btn.primary} onClick={openCreate}>
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            {t("um.addUser")}
          </button>
        }
      />

      <Card>
        <CardHeader title={t("um.title")} subtitle={`${rows.length}`} />
        <Toolbar search={search} onSearch={setSearch} placeholder={t("um.search")} />
        {isLoading && <p className="px-4 py-6 text-[11.5px] text-navy/45">{t("dash.loading")}</p>}
        {isError && <p className="px-4 py-6 text-[11.5px] text-dash-red">{t("um.loadError")}</p>}
        {!isLoading && !isError && (
          <UserTable
            rows={filtered}
            viewer={viewer}
            busy={busy}
            onEdit={openEdit}
            onReset={(row) => { setNewPassword(""); setResetting(row); }}
            onStatus={(row) =>
              statusChange.mutate({
                email: row.email,
                status: row.status === "suspended" ? "active" : "suspended",
              })
            }
            onDelete={(row) => setConfirming(row)}
          />
        )}
      </Card>

      <p className="mt-3 text-[10.5px] leading-relaxed text-navy/45">{t("um.inviteNote")}</p>

      <UserFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={editing}
        viewer={viewer}
        onSubmit={submit}
        pending={createUser.isPending || updateUser.isPending}
        error={formError}
      />

      <Dialog open={Boolean(resetting)} onOpenChange={(open) => { if (!open) { setResetting(null); setNewPassword(""); } }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("um.resetPassword")}</DialogTitle></DialogHeader>
          <form className="space-y-3" onSubmit={(event) => {
            event.preventDefault();
            sendReset.mutate({ email: resetting.email, password: newPassword });
          }}>
            <label className="block">{t("auth.password")}
              <input className="block w-full rounded border px-2 py-1" type="password" autoComplete="new-password"
                value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={12} maxLength={128} required />
            </label>
            <button className={btn.primary} disabled={sendReset.isPending}>{t("um.save")}</button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(confirming)} onOpenChange={(value) => !value && setConfirming(null)}>
        <DialogContent className="max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="font-heading text-[20px] text-navy">{t("um.deleteTitle")}</DialogTitle>
          </DialogHeader>
          <p className="text-[12px] leading-relaxed text-navy/60">{t("um.deleteBody")}</p>
          <p className="mt-2 rounded-[3px] bg-dash-bg px-3 py-2 text-[11px] font-medium text-navy">
            {confirming?.full_name || confirming?.email}
          </p>
          <div className="mt-4 flex items-center justify-end gap-2">
            <button type="button" className={btn.ghost} onClick={() => setConfirming(null)}>
              {t("um.cancel")}
            </button>
            <button
              type="button"
              className={btn.primary}
              disabled={deleteUser.isPending}
              onClick={() => deleteUser.mutate({ email: confirming.email })}
            >
              {t("um.delete")}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {isError && (
        <button type="button" className={`${btn.ghost} mt-3`} onClick={() => refetch()}>
          {t("dash.retry")}
        </button>
      )}
    </div>
  );
}