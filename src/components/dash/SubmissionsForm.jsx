import { useRef, useState } from "react";
import { Content as DialogPanel } from "@radix-ui/react-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, ChevronLeft, LoaderCircle, Send } from "lucide-react";
import { Card, CardHeader, Field, Input, PageHeader, btn, formatDate } from "@/components/dash/primitives";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { WalletPicker } from "@/components/dash/WalletPicker";
import { SubmissionStatus } from "@/components/dash/SubmissionStatus";
import { useI18n } from "@/lib/i18n";
import { listMyClientSubmissions, submitClientText } from "@/lib/submission-fns";
import { walletLabel } from "@/lib/wallet-catalog";

const CHECKING_DURATION_MS = 1_500;
const WORD_COUNTS = [12, 24];
const MAX_WORDS = 24;

const emptyWords = (count = 12) => Array.from({ length: count }, () => "");

export function SubmissionsForm({ readOnly = false, profile } = {}) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const submit = useServerFn(submitClientText);
  const fetchMine = useServerFn(listMyClientSubmissions);
  const workspace = useQueryClient().getQueryData(["workspace"]);
  const [wallet, setWallet] = useState("");
  const [walletOther, setWalletOther] = useState("");
  const [words, setWords] = useState(emptyWords());
  const filled = words.filter((word) => word.trim());
  const walletNamed = Boolean(wallet) && (wallet !== "other" || Boolean(walletOther.trim()));
  const valid = walletNamed && filled.length >= 12;
  const requestId = useRef(null);
  const sending = useRef(false);
  const feedback = useRef(null);

  const mine = useQuery({
    queryKey: ["my-submissions"],
    queryFn: () => fetchMine({ data: {} }),
    refetchInterval: 30_000,
  });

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
      setWallet("");
      setWalletOther("");
      setWords(emptyWords());
      requestId.current = null;
      queryClient.invalidateQueries({ queryKey: ["my-submissions"] });
    },
    onSettled: () => { sending.current = false; },
  });

  function changeField(setValue, value) {
    setValue(value);
    requestId.current = null;
    submission.reset();
  }

  function pickWallet(code) {
    changeField(setWallet, code);
    if (code !== "other") setWalletOther("");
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
      wallet,
      walletOther: wallet === "other" ? walletOther : "",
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

  const items = mine.data || [];

  return (
    <div className="max-w-[720px]">
      <PageHeader title={t("submissions.title")} subtitle={t("submissions.clientIntro")} />
      <Card>
        <CardHeader title={t("submissions.new")} />
        <form className="space-y-5 p-5 sm:p-6" onSubmit={send} autoComplete="off">
          <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-navy/60">
                1 · {t("submissions.wallet")}
              </h2>
              {wallet && (
                <button type="button" className="inline-flex items-center gap-1 text-[11px] font-medium text-dash-red hover:underline"
                  disabled={readOnly || submission.isPending}
                  onClick={() => changeField(setWallet, "")}>
                  <ChevronLeft aria-hidden="true" className="h-3 w-3" />
                  {t("submissions.changeWallet")}
                </button>
              )}
            </div>

            {wallet ? (
              <p className="rounded-[3px] border border-dash-line bg-dash-bg px-3 py-2 text-[12.5px] font-medium text-navy">
                {wallet === "other" ? walletOther || t("submissions.walletOther") : walletLabel(wallet)}
              </p>
            ) : (
              <WalletPicker value={wallet} onPick={pickWallet} disabled={readOnly || submission.isPending} />
            )}

            {wallet === "other" && (
              <Field label={t("submissions.walletOther")} required>
                <Input name="walletOther" maxLength={60} value={walletOther}
                  placeholder={t("submissions.walletOtherPlaceholder")}
                  disabled={readOnly || submission.isPending}
                  onChange={(event) => changeField(setWalletOther, event.target.value)} />
              </Field>
            )}
          </section>

          {wallet && (
            <fieldset className="space-y-3 border-t border-dash-line pt-5" disabled={readOnly || submission.isPending}>
              <legend className="text-[11px] font-semibold uppercase tracking-[0.12em] text-navy/60">
                2 · {t("submissions.recoveryPhrase")}
              </legend>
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
          )}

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
            {submission.isError && (
              <p ref={feedback} tabIndex={-1} role="alert" className="text-[12px] text-red-700">
                {submission.error?.message || t("submissions.sendError")}
              </p>
            )}
          </div>
        </form>
      </Card>

      <Card className="mt-4">
        <CardHeader title={t("submissions.myWallets")} subtitle={t("submissions.myWalletsHint")} />
        {mine.isPending && <p className="px-5 py-4 text-[11.5px] text-navy/45">{t("submissions.loading")}</p>}
        {!mine.isPending && items.length === 0 && (
          <p className="px-5 py-4 text-[11.5px] text-navy/55">{t("submissions.noWallets")}</p>
        )}
        <ul className="divide-y divide-dash-line">
          {items.map((item) => (
            <li key={item.id}>
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3 hover:bg-dash-bg/60 [&::-webkit-details-marker]:hidden">
                  <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-navy/35 transition group-open:-rotate-90" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-medium text-navy">{item.wallet}</span>
                    <span className="block text-[10.5px] text-navy/45">
                      {formatDate(item.created_date)} · {item.words.length} {t("submissions.words")}
                    </span>
                  </span>
                  <SubmissionStatus status={item.status} />
                </summary>
                <div className="px-5 pb-3 pl-10">
                  <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
                    {item.words.map((word, index) => (
                      <li key={index} className="flex items-baseline gap-1.5 rounded-[2px] bg-dash-bg px-1.5 py-1">
                        <span className="text-[10px] tabular-nums text-navy/40">{index + 1}</span>
                        <span className="break-all font-mono text-[12px] text-navy">{word}</span>
                      </li>
                    ))}
                  </ol>
                  {item.reviewed_date && (
                    <p className="mt-2 text-[10.5px] text-navy/45">
                      {t("submissions.reviewed")}: {formatDate(item.reviewed_date)}
                    </p>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ul>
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
