import { Copy, ExternalLink, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { ASSET_CODES, assetMeta, explorerUrl, networkFor } from "@/lib/crypto-assets";
import { Card, formatDate } from "../primitives";
import { AssetIcon } from "./AssetIcon";
import { OwnershipBadge } from "./OwnershipBadge";

/** The client's confirmed personal wallets, one card per cryptocurrency. */
export function MyWalletCards({ addresses = [], pendingCount = 0 }) {
  const { t } = useI18n();

  const groups = ASSET_CODES.map((code) => ({
    meta: assetMeta(code),
    rows: addresses.filter((row) => row.asset === code),
  })).filter((group) => group.rows.length > 0);

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t("pw.copied"));
    } catch {
      toast.error(t("dash.errorGeneric"));
    }
  };

  return (
    <div className="space-y-4">
      <p className="rounded-[3px] border border-dash-line bg-white px-4 py-2.5 text-[11px] leading-relaxed text-navy/55">
        {t("pw.clientNote")}
      </p>

      {pendingCount > 0 && (
        <p className="rounded-[3px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-[11px] leading-relaxed text-amber-800">
          {t("pw.pendingNotice", { count: pendingCount })}
        </p>
      )}

      {groups.length === 0 ? (
        <Card className="px-6 py-12 text-center">
          <span className="mx-auto grid h-10 w-10 place-items-center rounded-[3px] bg-navy/5">
            <Wallet className="h-4 w-4 text-navy/40" aria-hidden="true" />
          </span>
          <p className="mt-3 font-heading text-[18px] text-navy">{t("pw.emptyClient")}</p>
          <p className="mx-auto mt-1.5 max-w-[420px] text-[11.5px] leading-relaxed text-navy/45">
            {t("pw.emptyClientHint")}
          </p>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <Card key={group.meta.code} className="flex flex-col">
              <div className="flex items-center gap-2.5 border-b border-dash-line px-4 py-3">
                <AssetIcon asset={group.meta.code} size={30} />
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium text-navy">{group.meta.name}</p>
                  <p className="text-[9.5px] uppercase tracking-[0.14em] text-navy/40">{group.meta.code}</p>
                </div>
              </div>

              <ul className="flex-1 divide-y divide-dash-line">
                {group.rows.map((record) => {
                  const network = networkFor(record.network);
                  const link = explorerUrl(record.network, record.address);
                  return (
                    <li key={record.id} className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-navy/45">
                          {network?.label || record.network}
                        </p>
                        <OwnershipBadge value={record.ownership_status} />
                      </div>

                      {record.label && <p className="mt-1 text-[11px] text-navy/70">{record.label}</p>}

                      <div className="mt-1.5 flex items-start gap-1.5">
                        <code className="min-w-0 flex-1 break-all rounded-[3px] bg-dash-bg/70 px-2 py-1 font-mono text-[10px] leading-relaxed text-navy/70">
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

                      <p className="mt-1.5 text-[9.5px] text-navy/35">
                        {t("pw.dateAdded")} {formatDate(record.added_date || record.created_date)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}
        </div>
      )}

      <p className="text-[10px] leading-relaxed text-navy/40">{t("pw.notPayable")}</p>
    </div>
  );
}