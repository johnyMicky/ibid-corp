import { useState } from "react";
import { ImageIcon, PhoneCall } from "lucide-react";
import { cn } from "@/lib/utils";
import { applicationClient } from "@/api/applicationClient";
import { Card, Select, btn } from "@/components/dash/primitives";
import { StatusDialog } from "@/components/dash/admin/client/StatusDialog";
import { LiveClock } from "@/components/dash/LiveClock";
import {
  AWAITING_REVIEW,
  CLIENT_STATUSES,
  STATUS_PREREQUISITE,
  formatCallback,
  needsCallback,
  needsComment,
  needsEvidence,
  statusLabel,
} from "@/lib/client-status";

export function ClientStatusCard({ t, profile, onSetStatus, onReview }) {
  const [pending, setPending] = useState("");

  const current = profile.client_status || "new";
  const history = profile.client_status_history || [];
  const seen = new Set([current, ...history.map((entry) => entry.status)]);

  const latestCallBack = history.find((entry) => entry.status === "call_back" && entry.callback_at);
  const upcoming =
    latestCallBack && new Date(latestCallBack.callback_at).getTime() > Date.now() ? latestCallBack : null;
  const callBackAt = upcoming ? formatCallback(upcoming.callback_at) : latestCallBack ? formatCallback(latestCallBack.callback_at) : "";

  const prerequisite = (value) => {
    const required = STATUS_PREREQUISITE[value];
    return required && !seen.has(required) ? required : "";
  };

  // The newest screenshot attached to a status, opened through a short-lived link.
  const latestEvidence = history.find((entry) => entry.evidence_uri);

  // A screenshot-backed outcome waits here until an administrator confirms it.
  const pendingReview =
    current === AWAITING_REVIEW ? history.find((entry) => entry.review_status === "pending") : null;

  const openEvidence = async () => {
    if (!latestEvidence) return;
    const { signed_url } = await applicationClient.integrations.Core.CreateFileSignedUrl({
      file_uri: latestEvidence.evidence_uri,
    });
    window.open(signed_url, "_blank", "noopener");
  };

  const choose = (value) => {
    if (!value || value === current) return;
    if (needsComment(value) || needsCallback(value) || needsEvidence(value)) {
      setPending(value);
      return;
    }
    onSetStatus.mutate({ id: profile.id, status: value });
  };

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2.5 px-3 py-2">
        <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-navy/40">
          {t("dash.clientStatus")}
        </span>
        <div className="w-[168px]">
          <Select
            value={current}
            onChange={(event) => choose(event.target.value)}
            disabled={onSetStatus.isPending}
            aria-label={t("dash.clientStatus")}
          >
            {CLIENT_STATUSES.filter((item) => item.value !== AWAITING_REVIEW).map((item) => {
              const blockedBy = prerequisite(item.value);
              return (
                <option key={item.value} value={item.value} disabled={!!blockedBy}>
                  {t(item.label)}
                  {blockedBy ? ` — ${t("dash.statusLocked", { prev: statusLabel(t, blockedBy) })}` : ""}
                </option>
              );
            })}
          </Select>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1 text-[10.5px]",
            upcoming ? "font-medium text-dash-red" : "text-navy/45",
          )}
        >
          <PhoneCall className="h-3 w-3" />
          {t("dash.upcomingCallback")}: {callBackAt || "—"}
        </span>
        {latestEvidence && (
          <button
            type="button"
            onClick={openEvidence}
            className="inline-flex items-center gap-1 text-[10.5px] font-medium text-navy/60 transition hover:text-dash-red"
          >
            <ImageIcon className="h-3 w-3" />
            {t("dash.viewEvidence")}
          </button>
        )}
        <span className="ml-auto">
          <LiveClock />
        </span>
      </div>

      {pendingReview && (
        <div className="flex flex-wrap items-center gap-2 border-t border-dash-line px-3 py-2">
          <span className="text-[10.5px] font-medium text-navy/70">
            {t("dash.reviewPending", { status: statusLabel(t, pendingReview.status) })}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              className={btn.small}
              disabled={onReview.isPending}
              onClick={() =>
                onReview.mutate({ id: profile.id, at: pendingReview.at, confirmed: false })
              }
            >
              {t("dash.notConfirmed")}
            </button>
            <button
              type="button"
              className={cn(btn.small, "border-transparent bg-dash-red text-white hover:bg-dash-red/90")}
              disabled={onReview.isPending}
              onClick={() => onReview.mutate({ id: profile.id, at: pendingReview.at, confirmed: true })}
            >
              {t("dash.confirm")}
            </button>
          </div>
        </div>
      )}

      <StatusDialog
        t={t}
        status={pending}
        saving={onSetStatus.isPending}
        onClose={() => setPending("")}
        onConfirm={(payload) => {
          onSetStatus.mutate({ id: profile.id, status: pending, ...payload });
          setPending("");
        }}
      />
    </Card>
  );
}