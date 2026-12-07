import { useNavigate, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { listPreviewClients } from "@/lib/preview-fns";
import { useI18n } from "@/lib/i18n";
import { inputClass } from "@/components/dash/primitives";

export default function ClientPreviewSelector() {
  const { t } = useI18n();
  const { clientId } = useSearch({ strict: false });
  const navigate = useNavigate();
  const load = useServerFn(listPreviewClients);
  const clients = useQuery({ queryKey: ["preview-clients"], queryFn: () => load({ data: {} }) });
  if (clients.isError) return <button type="button" onClick={() => clients.refetch()} className="text-xs text-dash-red">{t("dash.retry")}</button>;
  return (
    <label className="block min-w-0 flex-1 sm:max-w-sm">
      <span className="sr-only">{t("pv.selectClient")}</span>
      <select
        className={inputClass}
        value={clientId || ""}
        disabled={clients.isLoading}
        onChange={(event) => navigate({ to: ".", search: { clientId: event.target.value || undefined } })}
      >
        <option value="">{clients.isLoading ? t("dash.loading") : t("pv.selectClient")}</option>
        {(clients.data || []).map((client) => (
          <option key={client.id} value={client.id}>{client.name} · {client.email}</option>
        ))}
      </select>
    </label>
  );
}