import { useI18n } from "@/lib/i18n";
import { StatusBadge, btn, formatDate, formatDateTime } from "@/components/dash/primitives";
import { cn } from "@/lib/utils";

const ROLE_TONE = {
  super_admin: "border-red-200 bg-red-50 text-red-700",
  admin: "border-emerald-200 bg-emerald-50 text-emerald-700",
  agent: "border-violet-200 bg-violet-50 text-violet-700",
  client: "border-blue-200 bg-blue-50 text-blue-700",
};

function RoleTag({ role }) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[2px] border px-1.5 py-[2px] text-[9.5px] font-medium uppercase tracking-[0.08em]",
        ROLE_TONE[role] || ROLE_TONE.client,
      )}
    >
      {t(`role.${role || "client"}`)}
    </span>
  );
}

const TH = "border-b border-dash-line px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35";
const TD = "border-b border-dash-line px-3 py-2.5 align-middle text-[11.5px] text-navy";

/** Every account with the role the server enforces and its row actions. */
export function UserTable({ rows, onEdit, onStatus, onReset, onDelete, busy }) {
  const { t } = useI18n();

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] border-collapse text-left">
        <thead>
          <tr>
            <th className={TH}>{t("um.fullName")}</th>
            <th className={TH}>{t("um.email")}</th>
            <th className={TH}>{t("um.role")}</th>
            <th className={TH}>{t("um.status")}</th>
            <th className={TH}>{t("um.assignedClients")}</th>
            <th className={TH}>{t("um.created")}</th>
            <th className={TH}>{t("um.lastLogin")}</th>
            <th className={TH}>{t("um.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.email} className="hover:bg-navy/[0.02]">
              <td className={TD}>
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-dash-navy text-[10px] font-semibold text-white">
                    {String(row.full_name || row.email).charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] font-medium text-navy">
                      {row.full_name || "—"}
                      {row.is_self && (
                        <span className="ml-1.5 text-[9.5px] uppercase tracking-[0.08em] text-navy/40">
                          {t("um.you")}
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-[10px] text-navy/45">{row.username || "—"}</span>
                  </span>
                </div>
              </td>
              <td className={cn(TD, "text-[11px] text-navy/70")}>{row.email}</td>
              <td className={TD}>
                <RoleTag role={row.role} />
              </td>
              <td className={TD}>
                <StatusBadge namespace="acct" value={row.status} />
              </td>
              <td className={cn(TD, "tabular-nums")}>{row.role === "agent" ? row.assigned_clients : "—"}</td>
              <td className={cn(TD, "whitespace-nowrap text-[10.5px] text-navy/55")}>
                {row.created_date ? formatDate(row.created_date) : "—"}
              </td>
              <td className={cn(TD, "whitespace-nowrap text-[10.5px] text-navy/55")}>
                {row.last_login ? formatDateTime(row.last_login) : t("um.never")}
              </td>
              <td className={TD}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" className={btn.small} disabled={busy} onClick={() => onEdit(row)}>
                    {t("um.editUser")}
                  </button>
                  <button type="button" className={btn.small} disabled={busy} onClick={() => onReset(row)}>
                    {t("um.resetPassword")}
                  </button>
                  <button
                    type="button"
                    className={btn.small}
                    disabled={busy || row.is_self}
                    onClick={() => onStatus(row)}
                  >
                    {row.status === "suspended" ? t("um.reactivate") : t("um.suspend")}
                  </button>
                  <button
                    type="button"
                    className={cn(btn.small, "text-dash-red hover:border-dash-red/40 hover:text-dash-red")}
                    disabled={busy || row.is_self}
                    onClick={() => onDelete(row)}
                  >
                    {t("um.delete")}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="px-4 py-6 text-[11.5px] text-navy/45">{t("um.empty")}</p>}
    </div>
  );
}