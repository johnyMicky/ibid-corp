import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { setWhitelistUnlock } from "@/lib/link-fns";
import { useI18n } from "@/lib/i18n";
import { InstitutionMark } from "@/components/dash/banking/InstitutionMark";
import { Card, CardHeader, btn } from "@/components/dash/primitives";

/** The desk side of whitelisting: unlock it on a verified link, or lock it again. */
export function LinkedAccountsPanel({ rows = [], onChanged }) {
  const { t } = useI18n();
  const unlock = useServerFn(setWhitelistUnlock);
  const [busyId, setBusyId] = useState("");

  const toggle = async (row) => {
    setBusyId(row.id);
    try {
      await unlock({ data: { id: row.id, unlocked: !row.whitelist_unlocked } });
      onChanged?.();
    } finally {
      setBusyId("");
    }
  };

  return (
    <Card>
      <CardHeader title={t("lk.agentPanelTitle")} subtitle={t("lk.agentPanelSub")} />

      {!rows.length ? (
        <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("lk.agentPanelEmpty")}</p>
      ) : (
        <ul className="divide-y divide-dash-line">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <InstitutionMark name={row.institution} size={20} />
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] text-navy">{row.institution}</p>
                  <p className="text-[9.5px] uppercase tracking-[0.1em] text-navy/40">
                    {row.kind} · {row.reference || "—"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {row.whitelisted && (
                  <span className="inline-flex items-center rounded-[2px] border border-emerald-200 bg-emerald-50 px-1.5 py-[3px] text-[9px] font-semibold uppercase tracking-[0.08em] text-emerald-700">
                    {t("lk.whitelisted")}
                  </span>
                )}
                <button
                  type="button"
                  disabled={busyId === row.id}
                  onClick={() => toggle(row)}
                  className={row.whitelist_unlocked ? btn.small : `${btn.ghost} h-8`}
                >
                  {row.whitelist_unlocked ? t("lk.lockWhitelist") : t("lk.unlockWhitelist")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}