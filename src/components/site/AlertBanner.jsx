import { ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const DEFAULT_TEXT =
  "Be alert to fraudulent communications that misuse the name and details of IBID-CORP. We never ask for payments by transfer to release funds.";

export function AlertBanner({ content }) {
  const { language } = useI18n();
  const entry = content?.["security.banner_text"];
  const text = entry?.[language] || entry?.en || DEFAULT_TEXT;

  return (
    <div className="border-b border-black/5 bg-[#F4F5F6]">
      <div className="mx-auto flex max-w-[1320px] items-start gap-3 px-6 py-2.5 lg:px-10">
        <span className="mt-[1px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[2px] bg-brand">
          <ShieldCheck className="h-3 w-3 text-white" strokeWidth={2.6} />
        </span>
        <p className="text-[11.5px] leading-relaxed text-navy/65">
          <span className="font-semibold uppercase tracking-[0.14em] text-navy">Scam warning</span>
          <span className="mx-2 text-navy/20">|</span>
          {text}
        </p>
      </div>
    </div>
  );
}