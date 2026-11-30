import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { listPersonalWallets, setPersonalWalletArchived } from "@/lib/wallet-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, ErrorState, Loading, btn } from "../primitives";
import { PersonalWalletForm } from "./PersonalWalletForm";
import { PersonalWalletList } from "./PersonalWalletList";

/** Personal wallets held by one client profile, independent of research cases. */
export function PersonalWalletPanel({ clientEmail, isDemo }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const list = useServerFn(listPersonalWallets);
  const archive = useServerFn(setPersonalWalletArchived);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showArchived, setShowArchived] = useState(false);

  const query = useQuery({
    queryKey: ["personal-wallets", clientEmail],
    queryFn: () => list({ data: { clientEmail } }),
  });

  const rows = query.data?.items || [];
  const live = rows.filter((row) => !row.archived);
  const archived = rows.filter((row) => row.archived);
  const visible = showArchived ? archived : live;

  const archiving = useMutation({
    mutationFn: ({ id, next }) => archive({ data: { id, archived: next } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["personal-wallets"] });
      queryClient.invalidateQueries({ queryKey: ["client"] });
      toast.success(t("dash.savedChanges"));
    },
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  const startNew = () => {
    setEditing(null);
    setOpen(true);
  };

  return (
    <Card>
      <CardHeader
        title={t("pw.title")}
        subtitle={t("pw.titleSub")}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {archived.length > 0 && (
              <button type="button" onClick={() => setShowArchived((value) => !value)} className={btn.ghost}>
                {showArchived ? t("pw.hideArchived") : `${t("pw.showArchived")} (${archived.length})`}
              </button>
            )}
            <button type="button" onClick={startNew} className={btn.primary}>
              <Plus className="h-3.5 w-3.5" />
              {t("pw.add")}
            </button>
          </div>
        }
      />

      {query.isLoading && (
        <div className="p-5">
          <Loading rows={2} />
        </div>
      )}
      {query.isError && <ErrorState onRetry={() => query.refetch()} />}

      {!query.isLoading && !query.isError && visible.length === 0 && (
        <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("pw.empty")}</p>
      )}

      {visible.length > 0 && (
        <PersonalWalletList
          rows={visible}
          onEdit={(record) => {
            setEditing(record);
            setOpen(true);
          }}
          onArchive={(record, next) => archiving.mutate({ id: record.id, next })}
        />
      )}

      <p className="border-t border-dash-line px-5 py-2.5 text-[10px] leading-relaxed text-navy/40">{t("pw.notPayable")}</p>

      <PersonalWalletForm
        open={open}
        onOpenChange={setOpen}
        clientEmail={clientEmail}
        initial={editing}
      />
    </Card>
  );
}