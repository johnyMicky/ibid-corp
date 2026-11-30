export function CaseCard({ caseData, footer }) {
  return (
    <div className="overflow-hidden rounded-[4px] border border-border bg-white shadow-[0_30px_70px_-35px_rgba(16,24,32,0.45)]">
      <div className="flex items-center justify-between gap-3 bg-navy px-5 py-3">
        <p className="text-[9px] font-medium uppercase tracking-[0.18em] text-white/60">
          Case {caseData.reference}
        </p>
        <span className="rounded-[2px] bg-brand px-2 py-[3px] text-[8px] font-semibold uppercase tracking-[0.14em] text-white">
          {caseData.stage}
        </span>
      </div>

      <div className="border-t border-white/10 bg-navy px-5 pb-6 pt-5">
        <p className="text-[11.5px] text-white/55">{caseData.platform}</p>
        <p className="mt-2 font-heading text-[32px] leading-none text-white">{caseData.value}</p>
        <div className="mt-5 grid grid-cols-2 gap-4">
          <div>
            <p className="font-heading text-[22px] leading-none text-white">
              {caseData.accountsVerified}
            </p>
            <p className="mt-2 text-[8.5px] font-medium uppercase tracking-[0.16em] text-white/40">
              Accounts verified
            </p>
          </div>
          <div>
            <p className="font-heading text-[22px] leading-none text-white">
              {caseData.accounts.length}
            </p>
            <p className="mt-2 text-[8.5px] font-medium uppercase tracking-[0.16em] text-white/40">
              Accounts under review
            </p>
          </div>
        </div>
      </div>

      <ul className="divide-y divide-border">
        {caseData.accounts.map((account) => (
          <li key={account.name} className="flex items-center justify-between gap-3 px-5 py-3">
            <span className="text-[12px] text-navy">{account.name}</span>
            <span className="text-[8.5px] font-medium uppercase tracking-[0.14em] text-navy/40">
              {account.status}
            </span>
          </li>
        ))}
      </ul>

      {footer}
    </div>
  );
}