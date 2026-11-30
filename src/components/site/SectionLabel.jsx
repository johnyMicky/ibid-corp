export function SectionLabel({ number, children, tone = "muted" }) {
  const color = tone === "light" ? "text-white/40" : "text-navy/40";
  return (
    <p className={`text-[10px] font-medium uppercase tracking-[0.22em] ${color}`}>
      {number ? (
        <>
          <span className="tabular-nums">{number}</span>
          <span className="mx-2 opacity-60">—</span>
        </>
      ) : null}
      {children}
    </p>
  );
}