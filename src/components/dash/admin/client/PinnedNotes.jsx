import { useState } from "react";
import { Pin } from "lucide-react";
import { formatDateTime } from "@/components/dash/primitives";

export function PinnedNotes({ t, notes }) {
  const [openId, setOpenId] = useState(null);

  if (!notes?.length) {
    return <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.noPinnedNotes")}</p>;
  }

  return (
    <ul className="divide-y divide-dash-line">
      {notes.map((item) => {
        const open = openId === item.id;
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setOpenId(open ? null : item.id)}
              aria-expanded={open}
              className="flex w-full items-start gap-2 px-5 py-3 text-left transition hover:bg-navy/5"
            >
              <Pin className="mt-0.5 h-3 w-3 shrink-0 text-dash-red" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-medium text-navy">
                  {item.subject || t("dash.noSubject")}
                </span>
                <span className="mt-0.5 block text-[10.5px] text-navy/45">
                  {formatDateTime(item.created_date) || "—"}
                </span>
              </span>
            </button>
            {open && (
              <p className="whitespace-pre-line bg-navy/5 px-5 py-3 pl-10 text-[12px] leading-relaxed text-navy/75">
                {item.body}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}