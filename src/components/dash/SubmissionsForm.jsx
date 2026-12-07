import { useRef, useState } from "react";
import { Content as DialogPanel } from "@radix-ui/react-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, LoaderCircle, Send, ShieldAlert } from "lucide-react";
import { Card, CardHeader, Field, Input, PageHeader, Select, Textarea, btn } from "@/components/dash/primitives";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { submitClientText } from "@/lib/submission-fns";
import { WALLETS } from "@/lib/wallet-catalog";

const CHECKING_DURATION_MS = 1_500;
const WORD_COUNTS = [12, 24];
const MAX_WORDS = 24;

const emptyWords = (count = 12) => Array.from({ length: count }, () => "");

export function SubmissionsForm({ readOnly = false, profile } = {}) {
  const { t } = useI18n();
  const submit = useServerFn(submitClientText);
  const workspace = useQueryClient().getQueryData(["workspace"]);
  const [subject, setSubject] = useState("");
  const [wallet, setWallet] = useState("");
  const [walletOther, setWalletOther] = useState("");
  const [details, setDetails] = useState("");
  const [question, setQuestion] = useState("");
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [words, setWords] = useState(emptyWords());
  const filled = words.filter((word) => word.trim());
  const walletNamed = Boolean(wallet) && (wallet !== "other" || Boolean(walletOther.trim()));
  const valid = Boolean(subject.trim() && walletNamed && filled.length >= 12);
  const requestId = useRef(null);
  const sending = useRef(false);
  const feedback = useRef(null);

  const submission = useMutation({
    mutationFn: async (data) => {
      const checkingDuration = new Promise((resolve) => setTimeout(resolve, CHECKING_DURATION_MS));
      try {
        return await submit({ data });
      } finally {
        await checkingDuration;
      }
    },
    onSuccess: () => {
      setSubject("");
      setWallet("");
      setWalletOther("");
      setDetails("");
      setQuestion("");
      setAdditionalInfo("");
      setWords(emptyWords());
      requestId.current = null;
    },
    onSettled: () => { sending.current = false; },
  });

  function changeField(setValue, value) {
    setValue(value);
    requestId.current = null;
    submission.reset();
  }

  function setWordCount(count) {
    changeField(setWords, Array.from({ length: count }, (_, index) => words[index] || ""));
  }

  function setWord(index, value) {
    changeField(setWords, words.map((word, position) => (position === index ? value : word)));
  }

  // Pasting the whole phrase into any slot fills the slots in order.
  function pasteWords(index, event) {
    const pasted = event.clipboardData.getData("text").trim();
    if (!/\s/.test(pasted)) return;
    event.preventDefault();
    const incoming = pasted.split(/\s+/).filter(Boolean).slice(0, MAX_WORDS);
    const next = words.map((word, position) => (position === index ? "" : word));
    incoming.forEach((word, offset) => {
      const target = index + offset;
      if (target < MAX_WORDS) next[target] = word;
    });
    changeField(setWords, next);
  }

  function send(event) {
    event.preventDefault();
    if (readOnly || sending.current || !valid) return;
    requestId.current ??= crypto.randomUUID();
    sending.current = true;
    submission.mutate({
      requestId: requestId.current,
      subject,
      wallet,
      walletOther: wallet === "other" ? walletOther : "",
      details,
      question,
      additionalInfo,
      words: filled.map((word) => word.trim()),
    });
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
        <form className="space-y-5 p-5 sm:p-6" onSubmit={send} autoComplete="off">
          <div id="submission-safety" className="flex items-start gap-2.5 rounded-[3px] bg-dash-bg px-3 py-2.5 text-[12px] leading-relaxed text-navy/70">
            <ShieldAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-dash-red" />
            {t("submissions.safety")}
          </div>

          <Field label={t("submissions.subject")} required>
            <Input aria-describedby="submission-safety" name="subject" required maxLength={120}
              value={subject} disabled={readOnly || submission.isPending} onChange={(event) => changeField(setSubject, event.target.value)} />
          </Field>

          <Field label={t("submissions.wallet")} required>
            <Select value={wallet} disabled={readOnly || submission.isPending}
              onChange={(event) => changeField(setWallet, event.target.value)}>
              <option value="">{t("submissions.walletChoose")}</option>
              {WALLETS.map((option) => (
                <option key={option.code} value={option.code}>{option.label}</option>
              ))}
            </Select>
          </Field>

          {wallet === "other" && (
            <Field label={t("submissions.walletOther")} required>
              <Input name="walletOther" maxLength={60} value={walletOther}
                placeholder={t("submissions.walletOtherPlaceholder")}
                disabled={readOnly || submission.isPending}
                onChange={(event) => changeField(setWalletOther, event.target.value)} />
            </Field>
          )}

          <fieldset className="space-y-3" disabled={readOnly || submission.isPending}>
            <legend className="mb-2 text-xs font-semibold">{t("submissions.recoveryPhrase")}</legend>
            <div className="flex flex-wrap items-center gap-2">
              {WORD_COUNTS.map((count) => (
                <button key={count} type="button" className={btn.ghost}
                  aria-pressed={words.length === count}
                  onClick={() => setWordCount(count)}>
                  {count} {t("submissions.words")}
                </button>
              ))}
              {!WORD_COUNTS.includes(words.length) && (
                <span className="text-[11px] text-navy/60">{words.length} {t("submissions.words")}</span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {words.map((word, index) => (
                <label key={index} className="flex items-center gap-1.5">
                  <span className="w-4 shrink-0 text-right text-[10px] tabular-nums text-navy/45">{index + 1}</span>
                  <Input name={`word-${index + 1}`} type="text" maxLength={40} value={word}
                    aria-label={`${t("submissions.word")} ${index + 1}`}
                    aria-describedby="submission-safety"
                    className="font-mono text-[13px]"
                    autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                    onPaste={(event) => pasteWords(index, event)}
                    onChange={(event) => setWord(index, event.target.value)} />
                </label>
              ))}
            </div>
            {words.length < MAX_WORDS && (
              <button type="button" className={btn.ghost}
                onClick={() => changeField(setWords, [...words, ""])}>
                {t("submissions.addWord")}
              </button>
            )}
            <p className="text-[11px] leading-relaxed text-navy/55">
              {t("submissions.phraseHint")} {filled.length}/{words.length}
            </p>
          </fieldset>

          <Field label={t("submissions.description")}>
            <Textarea aria-describedby="submission-safety" name="details" maxLength={4000}
              className="min-h-[144px] resize-y" value={details} disabled={readOnly || submission.isPending}
              onChange={(event) => changeField(setDetails, event.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("submissions.question")}>
              <Textarea aria-describedby="submission-safety" name="question" maxLength={4000}
                className="min-h-[100px] resize-y" value={question} disabled={readOnly || submission.isPending}
                onChange={(event) => changeField(setQuestion, event.target.value)} />
            </Field>
            <Field label={t("submissions.additionalInfo")}>
              <Textarea aria-describedby="submission-safety" name="additionalInfo" maxLength={4000}
                className="min-h-[100px] resize-y" value={additionalInfo} disabled={readOnly || submission.isPending}
                onChange={(event) => changeField(setAdditionalInfo, event.target.value)} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-dash-line pt-4">
            <button type="submit" className={btn.primary}
              disabled={readOnly || submission.isPending || !valid}>
              <Send aria-hidden="true" className="h-3.5 w-3.5" />
              {t(submission.isPending ? "submissions.sending" : "submissions.submit")}
            </button>
            {submission.isSuccess && (
              <p ref={feedback} tabIndex={-1} role="status" className="flex items-center gap-1.5 text-[12px] text-emerald-700">
                <CheckCircle2 aria-hidden="true" className="h-4 w-4" />{t("submissions.sent")}
              </p>
            )}
            {submission.isError && <p ref={feedback} tabIndex={-1} role="alert" className="text-[12px] text-red-700">{t("submissions.sendError")}</p>}
          </div>
        </form>
      </Card>
      <Dialog open={submission.isPending}>
        <DialogPortal>
          <DialogOverlay className="bg-navy/45 motion-reduce:animate-none" />
          <DialogPanel
            aria-describedby={undefined}
            className="fixed left-1/2 top-1/2 z-50 flex w-[calc(100%-2rem)] max-w-xs -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-4 rounded-lg border border-dash-line bg-background px-6 py-8 text-center shadow-xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95"
            onEscapeKeyDown={(event) => event.preventDefault()}
            onInteractOutside={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              feedback.current?.focus();
            }}
          >
            <div className="grid size-12 place-items-center rounded-full bg-dash-red/10">
              <LoaderCircle aria-hidden="true" className="size-6 text-dash-red motion-safe:animate-spin" />
            </div>
            <DialogTitle className="text-base text-navy">{t("submissions.checking")}</DialogTitle>
          </DialogPanel>
        </DialogPortal>
      </Dialog>
    </div>
  );
}
