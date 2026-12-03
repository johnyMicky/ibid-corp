import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { rejectWithdrawalReview } from "@/lib/account-fns";
import { Card, CardHeader, Textarea, btn, formatDate } from "@/components/dash/primitives";
import { cn } from "@/lib/utils";

const KIND_KEY = {
  account: "dash.reqAccount",
  bank: "dash.reqBank",
  exchange: "dash.reqExchange",
  fiat: "dash.reqFiat",
  document: "dash.reqDocument",
};

const TONE = {
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  issued: "border-emerald-200 bg-emerald-50 text-emerald-700",
  declined: "border-red-200 bg-red-50 text-red-700",
};

export function RequestsTab({ t, requests, canReject, onChanged }) {
  const reject = useServerFn(rejectWithdrawalReview);
  const [editing, setEditing] = useState(null);
  const [comment, setComment] = useState("");
  const rejection = useMutation({
    mutationFn: () => reject({ data: { id: editing, comment: comment.trim() } }),
    onSuccess: () => {
      setEditing(null);
      setComment("");
      onChanged?.();
    },
  });
  return (
    <Card>
      <CardHeader title={t("dash.tabRequests")} subtitle={`${requests.length}`} />
      {!requests.length ? (
        <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.reqEmpty")}</p>
      ) : (
        <ul className="divide-y divide-dash-line">
          {requests.map((request) => (
            <li
              key={`${request.kind}-${request.id}`}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
            >
              <span className="min-w-0">
                <span className="block truncate text-[12px] font-medium text-navy">
                  {t(request.kind === "withdrawal" ? "lk.withdrawalRequests" : KIND_KEY[request.kind] || "dash.tabRequests")} · {request.title || "—"}
                </span>
                <span className="block text-[10.5px] text-navy/45">
                  {request.reference || "—"} · {formatDate(request.date)}
                </span>
              </span>
              <span
                className={cn(
                  "rounded-[2px] border px-1.5 py-[2px] text-[9.5px] font-medium uppercase tracking-[0.08em]",
                  TONE[request.status] || "border-amber-200 bg-amber-50 text-amber-700",
                )}
              >
                {request.kind === "withdrawal" && request.status === "declined"
                  ? t("lk.withdrawalRejected") : String(request.status || "—").replace(/_/g, " ")}
              </span>
              {canReject && request.kind === "withdrawal" && !request.isDemo &&
                ["pending", "requested"].includes(request.status) && editing !== request.id && (
                  <button type="button" className={btn.ghost} disabled={rejection.isPending} onClick={() => {
                    rejection.reset();
                    setEditing(request.id);
                    setComment("");
                  }}>{t("lk.rejectWithdrawal")}</button>
                )}
              {request.comment && <p className="basis-full whitespace-pre-wrap break-words text-sm">{request.comment}</p>}
              {editing === request.id && (
                <form className="basis-full space-y-2" onSubmit={(event) => { event.preventDefault(); rejection.mutate(); }}>
                  <label className="block text-sm">
                    {t("lk.withdrawalComment")}
                    <Textarea value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1000} required />
                  </label>
                  {rejection.isError && <p role="alert" className="text-sm text-dash-red">{rejection.error.message}</p>}
                  <button type="button" className={btn.ghost} disabled={rejection.isPending} onClick={() => setEditing(null)}>{t("dash.cancel")}</button>
                  <button type="submit" className={btn.primary} disabled={!comment.trim() || rejection.isPending}>{t("lk.rejectWithdrawal")}</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}