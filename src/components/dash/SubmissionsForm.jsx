import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Send, ShieldAlert } from "lucide-react";
import { Card, CardHeader, Field, Input, PageHeader, Textarea, btn } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { submitClientText } from "@/lib/submission-fns";

export function SubmissionsForm({ readOnly = false, profile } = {}) {
  const { t } = useI18n();
  const submit = useServerFn(submitClientText);
  const workspace = useQueryClient().getQueryData(["workspace"]);
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [transactionUrl, setTransactionUrl] = useState("");
  const requestId = useRef(null);
  const sending = useRef(false);

  const submission = useMutation({
    mutationFn: (data) => submit({ data }),
    onSuccess: () => {
      setSubject("");
      setDetails("");
      setTransactionUrl("");
      requestId.current = null;
    },
    onSettled: () => { sending.current = false; },
  });

  function changeField(setValue, event) {
    setValue(event.target.value);
    requestId.current = null;
    submission.reset();
  }

  function send(event) {
    event.preventDefault();
    if (readOnly || sending.current || !subject.trim() || !details.trim()) return;
    requestId.current ??= crypto.randomUUID();
    sending.current = true;
    submission.mutate({ requestId: requestId.current, subject, details, transactionUrl: transactionUrl.trim() || undefined });
  }

  const unavailable = readOnly ? profile?.is_demo || profile?.status === "suspended"
    : workspace?.actor?.isDemo || workspace?.actor?.status === "suspended";
  if (unavailable) {
    return (
      <div className="max-w-[720px]">
        <PageHeader title={t("submissions.title")} />
        <Card className="p-5 text-[12px] text-navy/70">{t("submissions.clientDenied")}</Card>
      </div>
    );
  }

  return (
    <div className="max-w-[720px]">
      <PageHeader title={t("submissions.title")} subtitle={t("submissions.clientIntro")} />
      <Card>
        <CardHeader title={t("submissions.new")} />
        <form className="space-y-5 p-5 sm:p-6" onSubmit={send}>
          <div id="submission-safety" className="flex items-start gap-2.5 rounded-[3px] bg-dash-bg px-3 py-2.5 text-[12px] leading-relaxed text-navy/70">
            <ShieldAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-dash-red" />
            {t("submissions.safety")}
          </div>
          <Field label={t("submissions.subject")} required>
            <Input aria-describedby="submission-safety" name="subject" required maxLength={120}
              value={subject} disabled={readOnly || submission.isPending} onChange={(event) => changeField(setSubject, event)} />
          </Field>
          <Field label={t("submissions.transactionLink")} hint={t("submissions.transactionLinkHint")}>
            <Input type="url" name="transactionUrl" maxLength={180} placeholder="https://…/tx/…"
              aria-describedby="submission-safety" value={transactionUrl} disabled={readOnly || submission.isPending}
              onChange={(event) => changeField(setTransactionUrl, event)} />
          </Field>
          <Field label={t("submissions.details")} required>
            <Textarea aria-describedby="submission-safety" name="details" required maxLength={4000}
              className="min-h-[144px] resize-y" value={details} disabled={readOnly || submission.isPending}
              onChange={(event) => changeField(setDetails, event)} />
          </Field>
          <div className="flex flex-wrap items-center gap-3 border-t border-dash-line pt-4">
            <button type="submit" className={btn.primary}
              disabled={readOnly || submission.isPending || !subject.trim() || !details.trim()}>
              <Send aria-hidden="true" className="h-3.5 w-3.5" />
              {t(submission.isPending ? "submissions.sending" : "submissions.submit")}
            </button>
            {submission.isSuccess && (
              <p role="status" className="flex items-center gap-1.5 text-[12px] text-emerald-700">
                <CheckCircle2 aria-hidden="true" className="h-4 w-4" />{t("submissions.sent")}
              </p>
            )}
            {submission.isError && <p role="alert" className="text-[12px] text-red-700">{t("submissions.sendError")}</p>}
          </div>
        </form>
      </Card>
    </div>
  );
}
