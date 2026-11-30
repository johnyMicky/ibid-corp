import { useState } from "react";
import { ChevronDown, Clock, Pin, PinOff, Trash2 } from "lucide-react";
import { btn, formatDateTime } from "@/components/dash/primitives";

const subjectOf = (item, t) => item.subject || t("dash.noSubject");

export function NoteList({ t, notes, setPinned, removeNote }) {
  const [openId, setOpenId] = useState(null);

  if (!notes?.length) {
    return <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.noNotes")}</p>;
  }

  return (
    <ul className="divide-y divide-dash-line">
      {notes.map((item) => {
        const open = openId === item.id;
        return (
          <li key={item.id} className="min-w-0">
            <button
              type="button"
              onClick={() => setOpenId(open ? null : item.id)}
              aria-expanded={open}
              className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-navy/5"
            >
              {item.pinned ? (
                <Pin className="h-3 w-3 shrink-0 text-dash-red" />
              ) : (
                <span className="h-3 w-3 shrink-0" />
              )}
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-navy">
                {subjectOf(item, t)}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-[10.5px] text-navy/45">
                <Clock className="h-3 w-3" />
                {formatDateTime(item.created_date) || "—"}
              </span>
              <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-navy/35 transition ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
              <div className="border-t border-dash-line bg-navy/5 px-5 py-3">
                <p className="whitespace-pre-line break-words text-[12.5px] leading-relaxed text-navy/80">
                  {item.body}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10.5px] text-navy/50">
                    {item.author_name || item.author_email}
                    {item.pinned && (
                      <span className="ml-2 inline-flex items-center gap-1 font-semibold uppercase tracking-[0.08em] text-dash-red">
                        <Pin className="h-3 w-3" />
                        {t("dash.pinned")}
                      </span>
                    )}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPinned.mutate({ id: item.id, pinned: !item.pinned })}
                      className={btn.small}
                      title={item.pinned ? t("dash.unpin") : t("dash.pin")}
                    >
                      {item.pinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />}
                      {item.pinned ? t("dash.unpin") : t("dash.pin")}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeNote.mutate(item.id)}
                      className={btn.small}
                      title={t("dash.remove")}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}