import { useState } from "react";
import { cn } from "@/lib/utils";
import { institutionDomain } from "@/lib/institution-logos";

function initials(name) {
  const words = String(name || "")
    .replace(/[^\p{L}\p{N} .]/gu, "")
    .split(/[\s.]+/)
    .filter(Boolean);
  if (!words.length) return "—";
  const letters = words.slice(0, 2).map((word) => word[0].toUpperCase()).join("");
  return letters;
}

/** The mark of one bank, exchange or wallet: its own logo, or its initials when the brand is unknown. */
export function InstitutionMark({ name, size = 24, className }) {
  const [failed, setFailed] = useState(false);
  const domain = institutionDomain(name);
  const inner = Math.round(size * 0.68);

  return (
    <span
      title={name || undefined}
      style={{ width: size, height: size }}
      className={cn(
        "institution-tile grid shrink-0 place-items-center overflow-hidden rounded-[3px] border border-dash-line",
        className,
      )}
    >
      {domain && !failed ? (
        <img
          src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`}
          alt=""
          loading="lazy"
          width={inner}
          height={inner}
          onError={() => setFailed(true)}
          style={{ width: inner, height: inner }}
          className="object-contain"
        />
      ) : (
        <span
          className="grid h-full w-full place-items-center bg-dash-navy font-semibold leading-none text-white"
          style={{ fontSize: Math.max(8, Math.round(size * 0.38)) }}
        >
          {initials(name)}
        </span>
      )}
    </span>
  );
}