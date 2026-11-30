import { Archive, ArchiveRestore, Copy, ExternalLink, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { assetMeta, explorerUrl, networkFor } from "@/lib/crypto-assets";
import { DemoBadge, formatDate } from "../primitives";
import { AssetIcon } from "./AssetIcon";
import { OwnershipBadge } from "./OwnershipBadge";

/** Staff view of a client's personal wallets: ownership state, evidence and history. */
export function PersonalWalletList({ rows = [], onEdit, onArchive }) {
  const { t } = useI18n();

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t("pw.copied"));
    } catch {
      toast.error(t("dash.errorGeneric"));
    }
  };

  return (
    <ul className="divide-y divide-dash-line">
      {rows.map((record) => {
        const meta = assetMeta(record.asset);
        const network = networkFor(record.network);
        const link = explorerUrl(record.network, record.address);
        return (
          <li key={record.id} className={`px-5 py-3 ${record.archived ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-2.5">
                <AssetIcon asset={record.asset} size={26} />
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium text-navy">
                    {meta.name} <span className="text-navy/40">· {meta.code}</span>
                  </p>
                  <p className="text-[9.5px] uppercase tracking-[0.12em] text-navy/40">
                    {network?.label || record.network}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {record.is_demo && <DemoBadge />}
                <OwnershipBadge value={record.ownership_status} />
                {record.archived && (
                  <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-navy/40">
                    {t("pw.archived")}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onEdit(record)}
                  aria-label={t("pw.edit")}
                  title={t("pw.edit")}
                  className="rounded-[3px] border border-dash-line p-1.5 text-navy/50 hover:text-navy"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onArchive(record, !record.archived)}
                  aria-label={record.archived ? t("pw.restore") : t("pw.archive")}
                  title={record.archived ? t("pw.restore") : t("pw.archive")}
                  className="rounded-[3px] border border-dash-line p-1.5 text-navy/50 hover:text-dash-red"
                >
                  {record.archived ? <ArchiveRestore className="h-3 w-3" /> : <Archive className="h-3 w-3" />}
                </button>
              </div>
            </div>

            {record.label && <p className="mt-1.5 text-[11px] text-navy/70">{record.label}</p>}

            <div className="mt-2 flex items-center gap-1.5">
              <code className="min-w-0 flex-1 break-all rounded-[3px] bg-dash-bg/70 px-2 py-1 font-mono text-[10.5px] text-navy/70">
                {record.address}
              </code>
              <button
                type="button"
                onClick={() => copy(record.address)}
                aria-label={t("pw.copy")}
                title={t("pw.copy")}
                className="shrink-0 rounded-[3px] border border-dash-line p-1.5 text-navy/50 hover:text-navy"
              >
                <Copy className="h-3 w-3" />
              </button>
              {link && (
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={t("pw.openExplorer")}
                  title={t("pw.openExplorer")}
                  className="shrink-0 rounded-[3px] border border-dash-line p-1.5 text-navy/50 hover:text-navy"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            {record.ownership_status !== "verified" && (
              <p className="mt-1.5 text-[10px] leading-relaxed text-amber-700">{t("pw.unverifiedNote")}</p>
            )}

            {record.evidence && (
              <p className="mt-1.5 text-[10.5px] leading-relaxed text-navy/50">
                <span className="font-medium text-navy/60">{t("pw.evidence")}: </span>
                {record.evidence}
              </p>
            )}

            <p className="mt-1 text-[9.5px] text-navy/35">
              {t("pw.dateAdded")} {formatDate(record.added_date || record.created_date)}
              {record.updated_date ? ` · ${t("pw.lastUpdated")} ${formatDate(record.updated_date)}` : ""}
              {record.updated_by ? ` · ${record.updated_by}` : ""}
            </p>

            {record.ownership_status === "verified" && record.verified_by && (
              <p className="mt-0.5 text-[9.5px] text-emerald-700">
                {t("pw.verifiedBy", {
                  name: record.verified_by,
                  date: formatDate(record.verified_at || record.updated_date),
                })}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}