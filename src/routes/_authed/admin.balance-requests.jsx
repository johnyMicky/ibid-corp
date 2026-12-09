import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeftRight, Check, Inbox, X } from "lucide-react";
import { Card, CardHeader, ErrorState, Field, Loading, PageHeader, Textarea, btn, formatDateTime } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { decideBalanceRequest, listBalanceRequests } from "@/lib/account-fns";

export const Route = createFileRoute("/_authed/admin/balance-requests")({
  head: () => ({ meta: [{ title: "Balance requests — IBID-CORP" }] }),
  component: BalanceRequests,
});

function BalanceRequests() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fetchQueue = useServerFn(listBalanceRequests);
  const decide = useServerFn(decideBalanceRequest);
  const [comments, setComments] = useState({});

  const queue = useQuery({
    queryKey: ["balance-requests"],
    queryFn: () => fetchQueue({ data: {} }),
    refetchInterval: 20000,
  });

  const mutation = useMutation({
    mutationFn: (payload) => decide({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["balance-requests"] });
      queryClient.invalidateQueries({ queryKey: ["account-requests"] });
      queryClient.invalidateQueries({ queryKey: ["exchange-requests"] });
      toast.success(t("dash.savedChanges"));
    },
    onError: (error) => toast.error(error?.message || t("dash.errorGeneric")),
  });

  const items = queue.data?.items || [];
  const key = (row) => `${row.kind}:${row.id}`;
  const commentFor = (row) => comments[key(row)] || "";
  const canDecide = (row) => commentFor(row).trim().length > 0;

  return (
    <div className="max-w-[860px]">
      <PageHeader eyebrow={t("dash.staffArea")} title="Balance requests" subtitle="Withdrawals and exchanges waiting for a decision." />
      <Card>
        <CardHeader title="Waiting" subtitle={`${items.length}`} />
        {queue.isPending && <div className="p-5"><Loading /></div>}
        {queue.isError && <ErrorState onRetry={() => queue.refetch()} />}
        {!queue.isPending && !queue.isError && items.length === 0 && (
          <div className="flex items-center justify-center gap-2 p-8 text-[12px] text-navy/65">
            <Inbox aria-hidden="true" className="h-4 w-4" />Nothing is waiting.
          </div>
        )}
        <ul className="divide-y divide-dash-line">
          {items.map((row) => (
            <li key={key(row)} className="px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-navy">
                    {row.kind === "exchange" ? (
                      <ArrowLeftRight aria-hidden="true" className="h-3.5 w-3.5 text-dash-red" />
                    ) : null}
                    {row.kind === "exchange"
                      ? `${row.from_amount} ${row.from_asset} → ${row.to_amount} ${row.to_asset}`
                      : `${row.amount} ${row.asset}`}
                  </p>
                  <p className="mt-1 text-[11px] text-navy/65">
                    {row.client_name} · {row.client_email}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-navy/45">
                    {row.kind === "exchange"
                      ? `${row.from_account} → ${row.to_account}`
                      : `${row.source_account} → ${row.destination_account || "—"}`}
                    {row.reference ? ` · ${row.reference}` : ""}
                  </p>
                </div>
                <time dateTime={row.created_date} className="shrink-0 text-[10.5px] text-navy/45">
                  {formatDateTime(row.created_date)}
                </time>
              </div>

              <div className="mt-2.5">
                <Field label="Comment (required)">
                  <Textarea
                    rows={2}
                    value={commentFor(row)}
                    onChange={(event) => setComments({ ...comments, [key(row)]: event.target.value })}
                  />
                </Field>
              </div>

              <div className="mt-2 flex gap-2">
                <button type="button" className={btn.small}
                  disabled={!canDecide(row) || mutation.isPending}
                  onClick={() => mutation.mutate({ kind: row.kind, id: row.id, decision: "approved", comment: commentFor(row) })}>
                  <Check aria-hidden="true" className="h-3 w-3" />Approve
                </button>
                <button type="button" className={btn.small}
                  disabled={!canDecide(row) || mutation.isPending}
                  onClick={() => mutation.mutate({ kind: row.kind, id: row.id, decision: "declined", comment: commentFor(row) })}>
                  <X aria-hidden="true" className="h-3 w-3" />Reject
                </button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
