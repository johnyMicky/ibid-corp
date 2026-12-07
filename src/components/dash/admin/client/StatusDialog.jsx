import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, Input, Spinner, Textarea, btn } from "@/components/dash/primitives";
import { applicationClient } from "@/api/applicationClient";
import { needsCallback, needsComment, needsEvidence, statusLabel } from "@/lib/client-status";

export function StatusDialog({ t, status, saving, onClose, onConfirm }) {
  const [comment, setComment] = useState("");
  const [callbackAt, setCallbackAt] = useState("");
  const [evidence, setEvidence] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef(null);

  useEffect(() => {
    setComment("");
    setCallbackAt("");
    setEvidence(null);
    setUploadError("");
  }, [status]);

  const commentRequired = needsComment(status);
  const callbackRequired = needsCallback(status);
  const evidenceRequired = needsEvidence(status);
  const valid =
    (!commentRequired || !!comment.trim()) &&
    (!callbackRequired || !!callbackAt) &&
    (!evidenceRequired || !!evidence);

  const pickFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setUploadError("");
    try {
      const { file_uri } = await applicationClient.integrations.Core.UploadPrivateFile({ file });
      setEvidence({ uri: file_uri, name: file.name });
    } catch {
      setUploadError(t("dash.uploadFailed"));
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={!!status} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md rounded-[3px]">
        <DialogHeader>
          <DialogTitle className="text-[14px] text-navy">
            {t("dash.setStatus")}: {status ? statusLabel(t, status) : ""}
          </DialogTitle>
          <DialogDescription className="text-[11.5px] text-navy/50">
            {evidenceRequired
              ? t("dash.evidenceHint")
              : callbackRequired
                ? t("dash.callbackHint")
                : t("dash.commentRequired")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {callbackRequired && (
            <Field label={t("dash.callbackAt")} required>
              <Input
                type="datetime-local"
                value={callbackAt}
                onChange={(event) => setCallbackAt(event.target.value)}
              />
            </Field>
          )}
          {evidenceRequired && (
            <div>
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
                {t("dash.evidenceShot")}
                <span className="ml-1 text-dash-red">*</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className={btn.ghost}
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                >
                  {uploading ? <Spinner /> : <ImagePlus className="h-3.5 w-3.5" />}
                  {uploading ? t("dash.uploading") : t("dash.evidenceUpload")}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => pickFile(event.target.files?.[0])}
                />
                {evidence && <span className="truncate text-[11px] text-navy/60">{evidence.name}</span>}
              </div>
              <span className="mt-1 block text-[10.5px] leading-relaxed text-navy/40">
                {t("dash.balanceEvidenceRequired")}
              </span>
              {uploadError && <span className="mt-1 block text-[10.5px] text-dash-red">{uploadError}</span>}
            </div>
          )}
          <Field label={t("dash.comment")} required={commentRequired}>
            <Textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder={t("dash.commentPlaceholder")}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className={btn.ghost} onClick={onClose}>
              {t("dash.cancel")}
            </button>
            <button
              type="button"
              className={btn.primary}
              disabled={!valid || saving}
              onClick={() =>
                onConfirm({
                  comment: comment.trim(),
                  callback_at: callbackAt ? new Date(callbackAt).toISOString() : "",
                  evidence_uri: evidence?.uri || "",
                  evidence_name: evidence?.name || "",
                })
              }
            >
              {saving && <Spinner />}
              {t("dash.confirm")}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}