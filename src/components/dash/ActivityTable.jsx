import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, ExternalLink } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { lastSeenLabel } from "@/lib/presence-format";
import { PresenceDot } from "./PresenceDot";
import { StatusBadge, formatDate, formatDateTime, inputClass } from "./primitives";
import { Toolbar } from "./table";

const SORTS = ["name", "email", "created", "lastSeen", "status"];

function Select({ value, onChange, children, label }) {
  return (
    <label className="flex items-center gap-1.5">
      <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-navy/35">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClass} h-8 w-auto min-w-[104px] text-[11px]`}>
        {children}
      </select>
    </label>
  );
}

export function ActivityTable({ rows, filters, onChange, sort, dir, onSort, countries, languages }) {
  const { t, language } = useI18n();
  const set = (key) => (value) => onChange({ ...filters, [key]: value });

  const header = (key, label) => (
    <th className="whitespace-nowrap border-b border-dash-line px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">
      <button
        type="button"
        onClick={() => onSort(key)}
        className="inline-flex items-center gap-1 hover:text-navy"
      >
        {label}
        {sort === key && (dir === "asc" ? <ArrowUp className="h-2.5 w-2.5" /> : <ArrowDown className="h-2.5 w-2.5" />)}
      </button>
    </th>
  );

  return (
    <div className="overflow-hidden rounded-[4px] border border-dash-line bg-white">
      <Toolbar search={filters.q} onSearch={set("q")} placeholder={t("act.search")}>
        <Select label={t("act.presence")} value={filters.presence} onChange={set("presence")}>
          <option value="all">{t("act.all")}</option>
          <option value="online">{t("act.onlineOnly")}</option>
          <option value="offline">{t("act.offlineOnly")}</option>
        </Select>
        <Select label={t("act.activeWindow")} value={filters.active} onChange={set("active")}>
          <option value="all">{t("act.all")}</option>
          <option value="today">{t("act.today")}</option>
          <option value="7d">{t("act.days7")}</option>
          <option value="30d">{t("act.days30")}</option>
        </Select>
        <Select label={t("act.registered")} value={filters.registered} onChange={set("registered")}>
          <option value="all">{t("act.all")}</option>
          <option value="today">{t("act.today")}</option>
          <option value="7d">{t("act.days7")}</option>
          <option value="30d">{t("act.days30")}</option>
        </Select>
        <Select label={t("act.country")} value={filters.country} onChange={set("country")}>
          <option value="">{t("act.all")}</option>
          {countries.map((country) => (
            <option key={country} value={country}>{country}</option>
          ))}
        </Select>
        <Select label={t("act.language")} value={filters.language} onChange={set("language")}>
          <option value="">{t("act.all")}</option>
          {languages.map((code) => (
            <option key={code} value={code}>{code.toUpperCase()}</option>
          ))}
        </Select>
        <Select label={t("act.status")} value={filters.status} onChange={set("status")}>
          <option value="">{t("act.all")}</option>
          <option value="active">{t("dash.statusActive")}</option>
          <option value="suspended">{t("dash.statusSuspended")}</option>
        </Select>
      </Toolbar>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1240px] border-collapse text-left">
          <thead>
            <tr>
              <th className="border-b border-dash-line px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">
                {t("act.clientId")}
              </th>
              {header("name", t("act.name"))}
              {header("email", t("act.email"))}
              <th className="border-b border-dash-line px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">{t("act.phone")}</th>
              <th className="border-b border-dash-line px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">{t("act.country")}</th>
              <th className="border-b border-dash-line px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">{t("act.language")}</th>
              {header("created", t("act.registration"))}
              <th className="border-b border-dash-line px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">{t("act.signIn")}</th>
              <th className="border-b border-dash-line px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">{t("act.presence")}</th>
              <th className="border-b border-dash-line px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">{t("act.lastLogin")}</th>
              {header("lastSeen", t("act.lastSeen"))}
              {header("status", t("act.status"))}
              <th className="border-b border-dash-line px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">{t("act.agent")}</th>
              <th className="border-b border-dash-line px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35">{t("act.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={14} className="px-4 py-10 text-center text-[11.5px] text-navy/45">
                  {t("act.empty")}
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.userId} className="border-b border-dash-line/70 last:border-0 hover:bg-dash-bg/50">
                <td className="px-3 py-2.5 font-mono text-[10px] text-navy/40">{String(row.id).slice(0, 8)}</td>
                <td className="px-3 py-2.5 text-[11.5px] font-medium text-navy">{row.full_name || "—"}</td>
                <td className="px-3 py-2.5 text-[11px] text-navy/60">{row.email}</td>
                <td className="px-3 py-2.5 text-[11px] text-navy/55">{row.phone || "—"}</td>
                <td className="px-3 py-2.5 text-[11px] text-navy/55">{row.country || "—"}</td>
                <td className="px-3 py-2.5 text-[11px] uppercase text-navy/55">{row.locale || "—"}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-[11px] text-navy/55">{formatDate(row.created_date)}</td>
                <td className="px-3 py-2.5 text-[11px] capitalize text-navy/55">{row.auth_provider || "unknown"}</td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <PresenceDot lastSeen={row.last_seen} label />
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-[11px] text-navy/55">
                  {row.last_login ? formatDateTime(row.last_login) : t("act.neverLoggedIn")}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-[11px] text-navy/55">
                  {lastSeenLabel(row.last_seen, language)}
                </td>
                <td className="px-3 py-2.5">
                  <StatusBadge namespace="acct" value={row.status} />
                </td>
                <td className="px-3 py-2.5 text-[11px] text-navy/55">{row.assigned_agent_email || "—"}</td>
                <td className="px-3 py-2.5">
                  {row.role === "client" ? (
                    <Link
                      to="/admin/clients/$clientId"
                      params={{ clientId: row.id }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-dash-red hover:underline"
                    >
                      {t("act.open")}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  ) : (
                    <span className="text-[10px] uppercase tracking-[0.1em] text-navy/30">{t("act.staff")}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}