import { Copy, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { explorerUrl, networkFor } from "@/lib/crypto-assets";
import { formatDate } from "../primitives";
import { AssetIcon } from "./AssetIcon";
import { VerificationBadge } from "./badges";

export function AddressList({ addresses = [], editable = false, onEdit, onDelete }) {
  const { t } = useI18n();

  if (!addresses.length) {
    return <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("cr.noAddresses")}</p>;
  }

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t("cr.copied"));
    } catch {
      toast.error(t("dash.errorGeneric"));
    }
  };

  return (
    <ul className="divide-y divide-dash-line">
      {addresses.map((record) => {
        const network = networkFor(record.network);
        const link = record.verification_status === "verified" ? explorerUrl(record.network, record.address) : "";
        return (
          <li key={record.id} className="px-5 py-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-2.5">
                <AssetIcon asset={record.asset} size={26} />
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium text-navy">
                    {record.label || network?.label || record.asset}
                  </p>
                  <p className="text-[9.5px] uppercase tracking-[0.12em] text-navy/40">
                    {record.asset} · {network?.label || record.network}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <VerificationBadge value={record.verification_status} />
                {editable && onEdit && (
                  <button
                    type="button"
                    onClick={() => onEdit(record)}
                    aria-label={t("cr.editAddress")}
                    className="rounded-[3px] border border-dash-line p-1.5 text-navy/50 hover:text-navy"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                )}
                {editable && onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(record)}
                    aria-label={t("cr.remove")}
                    className="rounded-[3px] border border-dash-line p-1.5 text-navy/50 hover:text-dash-red"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-2 flex items-center gap-1.5">
              <code className="min-w-0 flex-1 truncate rounded-[3px] bg-dash-bg/70 px-2 py-1 font-mono text-[10.5px] text-navy/70">
                {record.address}
              </code>
              <button
                type="button"
                onClick={() => copy(record.address)}
                aria-label={t("cr.copy")}
                title={t("cr.copy")}
                className="rounded-[3px] border border-dash-line p-1.5 text-navy/50 hover:text-navy"
              >
                <Copy className="h-3 w-3" />
              </button>
              {link && (
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={t("cr.openExplorer")}
                  title={t("cr.openExplorer")}
                  className="rounded-[3px] border border-dash-line p-1.5 text-navy/50 hover:text-navy"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            {record.purpose && <p className="mt-2 text-[10.5px] leading-relaxed text-navy/50">{record.purpose}</p>}
            <p className="mt-1 text-[9.5px] text-navy/35">
              {t("cr.added")} {formatDate(record.added_date || record.created_date)}
              {record.updated_date ? ` · ${t("cr.updated")} ${formatDate(record.updated_date)}` : ""}
              {record.source ? ` · ${record.source}` : ""}
            </p>
          </li>
        );
      })}
    </ul>
  );
}