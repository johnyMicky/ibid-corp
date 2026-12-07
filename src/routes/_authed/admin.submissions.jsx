import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, ChevronLeft, ChevronRight, Inbox, Wallet, X } from "lucide-react";
import { Card, ErrorState, Loading, PageHeader, btn, formatDateTime } from "@/components/dash/primitives";
import { SubmissionStatus } from "@/components/dash/SubmissionStatus";
import { useI18n } from "@/lib/i18n";
import { listClientSubmissions, reviewClientSubmission } from "@/lib/submission-fns";

export const Route = createFileRoute("/_authed/admin/submissions")({
  head: () => ({ meta: [{ title: "Wallet verification — IBID-CORP" }] }),
  component: SubmissionsInbox,
});

function SubmissionsInbox() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fetchSubmissions = useServerFn(listClientSubmissions);
  const review = useServerFn(reviewClientSubmission);
  const [cursors, setCursors] = useState([]);
  const after = cursors.at(-1);
  const isAdmin = queryClient.getQueryData(["workspace"])?.actor?.isAdmin === true;
  const inbox = useQuery({
    queryKey: ["client-submissions", after],
    queryFn: () => fetchSubmissions({ data: { after } }),
    enabled: isAdmin,
    refetchInterval: after ? false : 15000,
  });

  const reviewMutation = useMutation({
    mutationFn: (payload) => review({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client-submissions"] });
      queryClient.invalidateQueries({ queryKey: ["my-submissions"] });
      toast.success(t("submissions.statusSaved"));
    },
    onError: (error) => toast.error(error?.message || t("dash.errorGeneric")),
  });

  const page = isAdmin ? inbox.data : undefined;

  return (
    <div className="max-w-[860px]">
      <PageHeader title={t("submissions.title")} subtitle={t("submissions.adminIntro")} />
      <Card>
        {!isAdmin && <p role="alert" className="p-5 text-[12px] text-navy/70">{t("submissions.denied")}</p>}
        {isAdmin && inbox.isPending && <div className="p-5"><Loading /></div>}
        {isAdmin && inbox.isError && <ErrorState onRetry={() => inbox.refetch()} />}
        {page?.items.length === 0 && (
          <div className="flex items-center justify-center gap-2 p-8 text-[12px] text-navy/65">
            <Inbox aria-hidden="true" className="h-4 w-4" />{t("submissions.empty")}
          </div>
        )}
        {page?.items.map((item) => (
          <details key={item.id} className="group border-b border-dash-line last:border-b-0">
            <summary className="cursor-pointer list-none p-4 hover:bg-dash-bg/70 sm:px-5 [&::-webkit-details-marker]:hidden">
              <div className="flex items-start gap-3">
                <ChevronRight aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-dash-red group-open:rotate-90" />
                <div className="min-w-0 flex-1">
                  <h2 className="break-words text-[13px] font-semibold text-navy">{item.wallet || item.subject}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-navy/70">
                    <span className="font-semibold">{item.client_name}</span>
                    {item.client_name !== item.client_email && <span>· {item.client_email}</span>}
                    {item.wallet && (
                      <span className="inline-flex items-center gap-1 rounded-[2px] border border-dash-line px-1.5 py-[1px] text-[10px] font-semibold text-navy/70">
                        <Wallet aria-hidden="true" className="h-3 w-3" />{item.wallet}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <time dateTime={item.created_date} className="max-w-[32%] text-right text-[11px] text-navy/60">
                    {formatDateTime(item.created_date)}
                  </time>
                  <SubmissionStatus status={item.status} />
                </div>
              </div>
            </summary>

            {item.words?.length > 0 && (
              <div className="px-5 pb-4 pl-11">
                <h3 className="mb-1.5 text-[11px] font-semibold text-navy/65">
                  {item.wallet ? `${item.wallet} · ` : ""}
                  {t("submissions.recoveryPhrase")} · {item.words.length} {t("submissions.words")}
                </h3>
                <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
                  {item.words.map((word, index) => (
                    <li key={index} className="flex items-baseline gap-1.5 rounded-[2px] bg-dash-bg px-1.5 py-1">
                      <span className="text-[10px] tabular-nums text-navy/40">{index + 1}</span>
                      <span className="break-all font-mono text-[12px] text-navy">{word}</span>
                    </li>
                  ))}
                </ol>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button type="button" className={btn.small}
                    disabled={reviewMutation.isPending || item.status === "verified"}
                    onClick={() => reviewMutation.mutate({ id: item.id, status: "verified" })}>
                    <Check aria-hidden="true" className="h-3 w-3" />
                    {t("submissions.verify")}
                  </button>
                  <button type="button" className={btn.small}
                    disabled={reviewMutation.isPending || item.status === "rejected"}
                    onClick={() => reviewMutation.mutate({ id: item.id, status: "rejected" })}>
                    <X aria-hidden="true" className="h-3 w-3" />
                    {t("submissions.reject")}
                  </button>
                  {item.reviewed_date && (
                    <span className="text-[10.5px] text-navy/45">
                      {t("submissions.reviewed")}: {formatDateTime(item.reviewed_date)}
                      {item.reviewed_by ? ` · ${item.reviewed_by}` : ""}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Older submissions carried blockchain links instead of a phrase. */}
            {(item.transactions || (item.transaction ? [item.transaction] : [])).map((transaction, index) => (
              <p key={transaction.url} className="px-5 pb-3 pl-11 text-sm">
                <a className="text-dash-red underline" href={transaction.url} target="_blank" rel="noopener noreferrer">
                  {t("submissions.transactionLink")} {index + 1} · {transaction.network}
                </a>
              </p>
            ))}

            {/* Free-text fields exist only on submissions sent before the redesign. */}
            {[
              ["description", item.details],
              ["question", item.question],
              ["additionalInfo", item.additionalInfo],
            ].map(([key, value]) => value && (
              <div key={key} className="px-5 pb-4 pl-11">
                <h3 className="mb-1 text-[11px] font-semibold text-navy/65">{t(`submissions.${key}`)}</h3>
                <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-navy/80">{value}</p>
              </div>
            ))}
          </details>
        ))}
        {isAdmin && (after || page?.next) && (
          <div className="flex justify-end gap-2 border-t border-dash-line p-3">
            <button type="button" className={btn.ghost} disabled={!after} onClick={() => setCursors(cursors.slice(0, -1))}>
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />{t("submissions.previous")}
            </button>
            <button type="button" className={btn.ghost} disabled={!page?.next}
              onClick={() => setCursors([...cursors, page.next])}>
              {t("submissions.next")}<ChevronRight aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}
