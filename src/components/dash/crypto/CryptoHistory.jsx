import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, ChevronRight, Pencil, Search, Trash2, X } from "lucide-react";
import { getCryptoHistory } from "@/lib/crypto-fns";
import { useI18n } from "@/lib/i18n";
import { RECORD_TYPES, fiat, tokenAmount } from "@/lib/crypto-assets";
import { EmptyState, ErrorState, Loading, Select, formatDateTime, inputClass } from "../primitives";
import { AssetIcon } from "./AssetIcon";
import { RecordDetail } from "./RecordDetail";
import { RecordTypeLabel, VerificationBadge } from "./badges";

const EMPTY = { asset: "", type: "", from: "", to: "", search: "" };

export function CryptoHistory({ scope = "client", clientEmail, caseId, pageSize = 10, onCorrect, onEditAmounts, onDeleteRecord, superseded }) {
  const { t } = useI18n();
  const fetchHistory = useServerFn(getCryptoHistory);
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const query = useQuery({
    queryKey: ["crypto-history", scope, clientEmail || "", caseId || "", page, pageSize, filters],
    queryFn: () => fetchHistory({ data: { scope, clientEmail, caseId, page, pageSize, ...filters } }),
    refetchInterval: 60000,
  });

  useEffect(() => {
    setPage(1);
  }, [filters]);

  const data = query.data;
  const showInternal = scope !== "client";
  const set = (patch) => setFilters((current) => ({ ...current, ...patch }));
  const dirty = Object.values(filters).some(Boolean);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-dash-line px-4 py-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy/30" />
          <input
            value={filters.search}
            onChange={(event) => set({ search: event.target.value })}
            placeholder={t("cr.search")}
            className={`${inputClass} pl-8`}
            aria-label={t("cr.search")}
          />
        </div>
        <Select
          value={filters.asset}
          onChange={(event) => set({ asset: event.target.value })}
          aria-label={t("cr.asset")}
          className="w-auto min-w-[124px]"
        >
          <option value="">{t("cr.allAssets")}</option>
          <option value="BTC">BTC</option>
          <option value="ETH">ETH</option>
          <option value="USDT">USDT</option>
        </Select>
        <Select
          value={filters.type}
          onChange={(event) => set({ type: event.target.value })}
          aria-label={t("cr.type")}
          className="w-auto min-w-[124px]"
        >
          <option value="">{t("cr.allTypes")}</option>
          {RECORD_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(`cr.t.${type}`)}
            </option>
          ))}
        </Select>
        <input
          type="date"
          value={filters.from}
          onChange={(event) => set({ from: event.target.value })}
          aria-label={t("cr.from")}
          className={`${inputClass} w-[140px]`}
        />
        <input
          type="date"
          value={filters.to}
          onChange={(event) => set({ to: event.target.value })}
          aria-label={t("cr.to")}
          className={`${inputClass} w-[140px]`}
        />
        {dirty && (
          <button type="button" onClick={() => setFilters(EMPTY)} className="inline-flex items-center gap-1 text-[10.5px] text-navy/50 hover:text-navy">
            <X className="h-3 w-3" />
            {t("cr.clear")}
          </button>
        )}
      </div>

      {query.isLoading && <Loading rows={4} />}
      {query.isError && <ErrorState onRetry={() => query.refetch()} />}
      {data && data.total === 0 && <EmptyState title={t("cr.empty")} />}

      {data && data.total > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] border-collapse text-left">
              <thead>
                <tr>
                  {[
                    t("cr.recordId"),
                    t("cr.asset"),
                    t("cr.quantity"),
                    t("cr.valueAtRecord"),
                    t("cr.date"),
                    t("cr.type"),
                    t("cr.description"),
                    t("cr.verification"),
                    ...((onEditAmounts || onDeleteRecord) ? [t("dash.actions")] : []),
                  ].map((header) => (
                    <th
                      key={header}
                      className="border-b border-dash-line px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((record) => {
                  const decimals = record.asset === "USDT" ? 2 : 8;
                  return (
                    <tr
                      key={record.id}
                      onClick={() => setSelected(record)}
                      className="cursor-pointer border-b border-dash-line/70 transition last:border-0 hover:bg-dash-bg/60"
                    >
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[10.5px] text-navy/60">
                        {record.public_id || record.id.slice(-6)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <span className="flex items-center gap-2 text-[11px] font-semibold uppercase text-navy">
                          <AssetIcon asset={record.asset} size={20} />
                          {record.asset}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-navy/70">
                        {tokenAmount(record.quantity, decimals)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[11px] text-navy/70">
                        {fiat(record.original_usd, "USD")}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[10.5px] text-navy/50">
                        {formatDateTime(record.transaction_date || record.created_date)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[10.5px] text-navy/60">
                        <RecordTypeLabel value={record.record_type} />
                      </td>
                      <td className="max-w-[240px] truncate px-3 py-2.5 text-[10.5px] text-navy/55">
                        {record.description || record.notes || "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        <VerificationBadge value={record.verification_status} />
                      </td>
                      {(onEditAmounts || onDeleteRecord) && (
                        <td className="whitespace-nowrap px-3 py-2.5">
                          {!superseded?.has(record.id) && (
                            <div className="flex gap-2">
                              {onEditAmounts && (
                                <button type="button" className="rounded border border-dash-line p-1.5"
                                  title={t("cr.editRecord")} aria-label={t("cr.editRecord")}
                                  onClick={(event) => { event.stopPropagation(); onEditAmounts(record); }}>
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {onDeleteRecord && (
                                <button type="button" className="rounded border border-dash-line p-1.5 text-dash-red"
                                  title={t("dash.delete")} aria-label={t("dash.delete")}
                                  onClick={(event) => { event.stopPropagation(); onDeleteRecord(record); }}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dash-line px-4 py-2.5">
            <p className="text-[10.5px] text-navy/45">
              {data.total} {t("cr.records")} · {t("cr.page")} {data.page} {t("cr.of")} {data.pages}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={data.page <= 1}
                className="inline-flex h-7 items-center gap-1 rounded-[3px] border border-dash-line px-2 text-[10.5px] text-navy/60 disabled:opacity-40"
              >
                <ChevronLeft className="h-3 w-3" />
                {t("cr.prev")}
              </button>
              <button
                type="button"
                onClick={() => setPage((value) => Math.min(data.pages, value + 1))}
                disabled={data.page >= data.pages}
                className="inline-flex h-7 items-center gap-1 rounded-[3px] border border-dash-line px-2 text-[10.5px] text-navy/60 disabled:opacity-40"
              >
                {t("cr.next")}
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </>
      )}

      <RecordDetail
        record={selected}
        open={!!selected}
        onOpenChange={(next) => !next && setSelected(null)}
        showInternal={showInternal}
        canPublishScenario={data?.viewerIsAdmin && !superseded?.has(selected?.id)}
        onCorrect={
          onCorrect && !superseded?.has(selected?.id)
            ? (record) => {
                setSelected(null);
                onCorrect(record);
              }
            : undefined
        }
      />
    </div>
  );
}