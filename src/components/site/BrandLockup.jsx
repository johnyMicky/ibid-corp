export function BrandLockup({ tone = "light", size = "md" }) {
  const isLight = tone === "light";
  const box = size === "sm" ? "h-8 w-8 text-[11px]" : "h-9 w-9 text-[12.5px]";
  return (
    <span className="flex items-center gap-2.5">
      <span
        className={`grid shrink-0 place-items-center rounded-[2px] bg-brand font-semibold tracking-tight text-white ${box}`}
      >
        NR
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`text-[15px] font-semibold tracking-[-0.01em] ${isLight ? "text-white" : "text-navy"}`}
        >
          IBID-CORP
        </span>
        <span
          className={`mt-[5px] text-[8px] font-medium uppercase tracking-[0.3em] ${isLight ? "text-white/45" : "text-navy/45"}`}
        >
          Research
        </span>
      </span>
    </span>
  );
}