import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CalendarClock, Check, PhoneCall, Zap } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Spinner, btn } from "@/components/dash/primitives";
import { requestAgentCall } from "@/lib/call-fns";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const pad = (value) => String(value).padStart(2, "0");
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** Asks the agent for a call: as soon as possible, or on a day and time the client picks. */
export function RequestCallDialog({ caseId }) {
  const { t } = useI18n();
  const send = useServerFn(requestAgentCall);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("urgent");
  const [day, setDay] = useState("");
  const [time, setTime] = useState("10:00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(null);

  const start = () => {
    setMode("urgent");
    setDay(today());
    setTime("10:00");
    setBusy(false);
    setError("");
    setSent(null);
    setOpen(true);
  };

  const ready = mode === "urgent" || Boolean(day && time);

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await send({
        data: {
          case_id: caseId,
          mode,
          when: mode === "scheduled" ? `${day}T${time}:00` : null,
        },
      });
      setSent(result?.when || "");
    } catch {
      setError(t("bk.callFailed"));
    } finally {
      setBusy(false);
    }
  };

  const option = (value, icon, title, hint) => {
    const active = mode === value;
    const Icon = icon;
    return (
      <button
        type="button"
        onClick={() => setMode(value)}
        aria-pressed={active}
        className={cn(
          "flex w-full items-start gap-2.5 rounded-[3px] border px-3 py-2.5 text-left transition",
          active
            ? "border-dash-navy bg-dash-navy/[0.04] ring-1 ring-dash-navy/10"
            : "border-dash-line bg-white hover:border-navy/30",
        )}
      >
        <Icon className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", active ? "text-dash-red" : "text-navy/40")} aria-hidden="true" />
        <span className="min-w-0">
          <span className="block text-[11.5px] font-semibold text-navy">{title}</span>
          <span className="mt-0.5 block text-[10.5px] leading-relaxed text-navy/50">{hint}</span>
        </span>
      </button>
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={start}
        className="mt-2 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[3px] border border-dash-navy bg-white text-[11.5px] font-medium text-navy transition hover:bg-dash-navy hover:text-white"
      >
        <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
        {t("bk.requestCall")}
      </button>

      <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <DialogContent className="max-w-[400px] gap-0 rounded-[3px] p-0">
          <DialogHeader className="border-b border-dash-line px-5 py-3.5">
            <DialogTitle className="text-[12.5px] font-semibold text-navy">{t("bk.requestCallTitle")}</DialogTitle>
            <DialogDescription className="mt-0.5 text-[11px] leading-relaxed text-navy/50">
              {t("bk.requestCallSubtitle")}
            </DialogDescription>
          </DialogHeader>

          {sent === null ? (
            <div className="space-y-3 px-5 py-4">
              {option("urgent", Zap, t("bk.callUrgent"), t("bk.callUrgentHint"))}
              {option("scheduled", CalendarClock, t("bk.callScheduled"), t("bk.callScheduledHint"))}

              {mode === "scheduled" && (
                <div className="grid grid-cols-2 gap-2">
                  <Field label={t("bk.callDate")}>
                    <input
                      type="date"
                      value={day}
                      min={today()}
                      onChange={(event) => setDay(event.target.value)}
                      className="h-9 w-full rounded-[3px] border border-input bg-white px-2.5 text-[12px] text-navy focus:border-navy/40 focus:outline-none focus:ring-2 focus:ring-navy/5"
                    />
                  </Field>
                  <Field label={t("bk.callTime")}>
                    <input
                      type="time"
                      value={time}
                      onChange={(event) => setTime(event.target.value)}
                      className="h-9 w-full rounded-[3px] border border-input bg-white px-2.5 text-[12px] text-navy focus:border-navy/40 focus:outline-none focus:ring-2 focus:ring-navy/5"
                    />
                  </Field>
                </div>
              )}

              {error && <p className="text-[11px] text-dash-red">{error}</p>}

              <button type="button" onClick={submit} disabled={busy || !ready} className={cn(btn.primary, "w-full")}>
                {busy ? <Spinner /> : <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />}
                {busy ? t("bk.callSending") : t("bk.callSend")}
              </button>
            </div>
          ) : (
            <div className="px-5 py-5 text-center">
              <span className="mx-auto grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                <Check className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-2.5 text-[12.5px] font-semibold text-navy">{t("bk.callSent")}</p>
              <p className="mx-auto mt-1 max-w-[280px] text-[11px] leading-relaxed text-navy/50">
                {sent
                  ? t("bk.callSentScheduled", { when: sent })
                  : t("bk.callSentUrgent")}
              </p>
              <button type="button" onClick={() => setOpen(false)} className={cn(btn.ghost, "mt-4 w-full")}>
                {t("bk.callClose")}
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}