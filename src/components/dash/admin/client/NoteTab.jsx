import { Pin } from "lucide-react";
import { Card, CardHeader, Field, Input, Spinner, Textarea, btn } from "@/components/dash/primitives";
import { NoteList } from "@/components/dash/admin/client/NoteList";
import { PinnedNotes } from "@/components/dash/admin/client/PinnedNotes";

export function NoteTab({ t, notes, note, setNote, addNote, setPinned, removeNote }) {
  const pinned = (notes || []).filter((item) => item.pinned);
  const canSave = !!note.subject.trim() && !!note.body.trim();

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="min-w-0 lg:col-span-2">
        <CardHeader title={t("dash.notes")} subtitle={t("dash.notesHint")} />
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!canSave) return;
            addNote.mutate();
          }}
          className="space-y-3 border-b border-dash-line p-5"
        >
          <Field label={t("dash.subject")} required>
            <Input
              value={note.subject}
              onChange={(event) => setNote({ ...note, subject: event.target.value })}
              placeholder={t("dash.subjectPlaceholder")}
              maxLength={120}
            />
          </Field>
          <Textarea
            value={note.body}
            onChange={(event) => setNote({ ...note, body: event.target.value })}
            placeholder={t("dash.notePlaceholder")}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-[11.5px] text-navy/60">
              <input
                type="checkbox"
                checked={note.pinned}
                onChange={(event) => setNote({ ...note, pinned: event.target.checked })}
                className="h-3.5 w-3.5 rounded-[2px] border-input accent-dash-red"
              />
              <Pin className="h-3.5 w-3.5" />
              {t("dash.pinNote")}
            </label>
            <button type="submit" disabled={addNote.isPending || !canSave} className={btn.primary}>
              {addNote.isPending && <Spinner />}
              {t("dash.addNote")}
            </button>
          </div>
        </form>
        <NoteList t={t} notes={notes} setPinned={setPinned} removeNote={removeNote} />
      </Card>

      <Card>
        <CardHeader title={t("dash.pinnedNotes")} subtitle={t("dash.pinnedNotesHint")} />
        <PinnedNotes t={t} notes={pinned} />
      </Card>
    </div>
  );
}