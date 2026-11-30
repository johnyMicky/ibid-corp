import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCheck, Download, Paperclip, Send } from "lucide-react";
import { applicationClient } from "@/api/applicationClient";
import { useI18n } from "@/lib/i18n";
import { listMessages, markConversationRead, sendMessage } from "@/lib/dash-fns";
import { getTyping, touchTyping } from "@/lib/activity-fns";
import { Card, CardHeader, ErrorState, Spinner, btn, formatDateTime, inputClass } from "./primitives";

export function Conversation({ caseId, actor, disabled, title }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fetchMessages = useServerFn(listMessages);
  const send = useServerFn(sendMessage);
  const markRead = useServerFn(markConversationRead);
  const fetchTyping = useServerFn(getTyping);
  const pingTyping = useServerFn(touchTyping);

  const [body, setBody] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const { data: messages = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["messages", caseId],
    queryFn: () => fetchMessages({ data: { caseId } }),
    enabled: !!caseId,
    refetchInterval: 15000,
  });

  const { data: typing = [] } = useQuery({
    queryKey: ["typing", caseId],
    queryFn: () => fetchTyping({ data: { caseId } }),
    enabled: !!caseId,
    refetchInterval: 4000,
  });

  const lastPing = useRef(0);
  const ping = () => {
    const now = Date.now();
    if (!caseId || now - lastPing.current < 3000) return;
    lastPing.current = now;
    pingTyping({ data: { caseId } }).catch(() => null);
  };

  const hasUnread = messages.some(
    (message) => message.sender_email !== actor?.email && !(message.read_by || []).includes(actor?.email),
  );

  useEffect(() => {
    if (!caseId || !hasUnread) return;
    markRead({ data: { caseId } })
      .then(() => queryClient.invalidateQueries({ queryKey: ["workspace"] }))
      .catch(() => null);
  }, [caseId, hasUnread, markRead, queryClient]);

  const mutation = useMutation({
    mutationFn: (payload) => send({ data: payload }),
    onSuccess: () => {
      setBody("");
      setAttachment(null);
      setError("");
      queryClient.invalidateQueries({ queryKey: ["messages", caseId] });
      queryClient.invalidateQueries({ queryKey: ["workspace"] });
    },
    onError: (err) => setError(err?.message || t("dash.errorGeneric")),
  });

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return messages;
    return messages.filter((message) => String(message.body || "").toLowerCase().includes(needle));
  }, [messages, query]);

  async function pickFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const { file_uri } = await applicationClient.integrations.Core.UploadPrivateFile({ file });
      setAttachment({ file_uri, name: file.name });
    } catch {
      setError(t("dash.uploadFailed"));
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function openAttachment(message) {
    try {
      const { signed_url } = await applicationClient.integrations.Core.CreateFileSignedUrl({
        file_uri: message.attachment_uri,
      });
      window.open(signed_url, "_blank", "noopener");
    } catch {
      setError(t("dash.errorGeneric"));
    }
  }

  function submit(event) {
    event.preventDefault();
    if (!body.trim()) return;
    mutation.mutate({
      caseId,
      body: body.trim(),
      attachment_uri: attachment?.file_uri,
      attachment_name: attachment?.name,
    });
  }

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={title || t("dash.messages")}
        action={
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("dash.search")}
            className={`${inputClass} h-8 w-[170px]`}
          />
        }
      />
      <div className="max-h-[380px] min-h-[200px] flex-1 space-y-3 overflow-y-auto bg-dash-bg/60 p-4">
        {isLoading && <Spinner />}
        {isError && <ErrorState onRetry={() => refetch()} />}
        {!isLoading && !isError && visible.length === 0 && (
          <p className="py-10 text-center text-[11.5px] text-navy/45">{t("dash.noMessages")}</p>
        )}
        {visible.map((message) => {
          const mine = message.sender_email === actor?.email;
          const readByOther = (message.read_by || []).some((email) => email !== message.sender_email);
          return (
            <div key={message.id} className={mine ? "flex justify-end" : "flex justify-start"}>
              <div className={`max-w-[85%] ${mine ? "text-right" : "text-left"}`}>
                <div
                  className={`rounded-[4px] border px-3 py-2 text-left text-[12px] leading-relaxed ${
                    mine
                      ? "border-dash-navy/15 bg-dash-navy text-white"
                      : "border-dash-line bg-white text-navy"
                  }`}
                >
                  {!mine && (
                    <p className="mb-1 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-navy/40">
                      {message.sender_role === "staff" ? t("dash.staffReply") : t("dash.clientReply")} ·{" "}
                      {message.sender_name || message.sender_email}
                    </p>
                  )}
                  <p className="whitespace-pre-wrap">{message.body}</p>
                  {message.attachment_uri && (
                    <button
                      type="button"
                      onClick={() => openAttachment(message)}
                      className={`mt-2 inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-1 text-[10.5px] ${
                        mine ? "border-white/30 text-white/85" : "border-dash-line text-navy/70"
                      }`}
                    >
                      <Download className="h-3 w-3" />
                      {message.attachment_name || t("dash.attachment")}
                    </button>
                  )}
                </div>
                <p className="mt-1 flex items-center justify-end gap-1 text-[9.5px] text-navy/35">
                  {formatDateTime(message.created_date)}
                  {mine && readByOther && (
                    <>
                      <CheckCheck className="h-3 w-3" />
                      {t("dash.read")}
                    </>
                  )}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={submit} className="border-t border-dash-line p-3">
        {typing.length > 0 && (
          <p className="mb-2 text-[10.5px] italic text-navy/45">
            {typing.map((person) => person.name).join(", ")} {t("chat.typing")}
          </p>
        )}
        {error && <p className="mb-2 text-[11px] text-dash-red">{error}</p>}
        {attachment && (
          <p className="mb-2 flex items-center gap-1.5 text-[10.5px] text-navy/55">
            <Paperclip className="h-3 w-3" />
            {attachment.name}
            <button type="button" onClick={() => setAttachment(null)} className="text-dash-red">
              ×
            </button>
          </p>
        )}
        <div className="flex items-end gap-2">
          <textarea
            value={body}
            onChange={(event) => {
              setBody(event.target.value);
              ping();
            }}
            placeholder={t("dash.messagePlaceholder")}
            rows={2}
            disabled={disabled || mutation.isPending}
            className={`${inputClass} h-auto min-h-[46px] flex-1 py-2`}
          />
          <label className={`${btn.ghost} h-[46px] cursor-pointer px-2.5`} title={t("dash.attachment")}>
            <Paperclip className="h-3.5 w-3.5" />
            <input type="file" onChange={pickFile} className="hidden" disabled={uploading || disabled} />
          </label>
          <button type="submit" disabled={!body.trim() || mutation.isPending || disabled} className={`${btn.primary} h-[46px]`}>
            {mutation.isPending ? <Spinner /> : <Send className="h-3.5 w-3.5" />}
          </button>
        </div>
        {uploading && <p className="mt-1.5 text-[10.5px] text-navy/45">{t("dash.uploading")}</p>}
      </form>
    </Card>
  );
}