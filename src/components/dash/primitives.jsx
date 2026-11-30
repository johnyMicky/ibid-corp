import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { Check, Loader2, RefreshCw } from "lucide-react";

export const btn = {
  primary:
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-[3px] bg-dash-red px-3.5 text-[12px] font-medium text-white transition hover:brightness-95 disabled:opacity-50",
  ghost:
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-[3px] border border-dash-line bg-white px-3.5 text-[12px] font-medium text-navy/70 transition hover:border-navy/30 hover:text-navy disabled:opacity-50",
  quiet:
    "inline-flex items-center gap-1.5 text-[11.5px] font-medium text-dash-red transition hover:underline",
  small:
    "inline-flex h-8 items-center gap-1 rounded-[3px] border border-dash-line px-2.5 text-[11px] text-navy/65 transition hover:border-navy/30 hover:text-navy",
};

export function Card({ className, children }) {
  return (
    <section
      className={cn(
        "rounded-[3px] border border-dash-line bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function CardHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dash-line px-5 py-3.5">
      <div>
        <h2 className="text-[12.5px] font-semibold tracking-[-0.005em] text-navy">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[11px] text-navy/50">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-dash-red">{eyebrow}</p>
        )}
        <h1 className="mt-2 font-heading text-[27px] leading-tight text-navy">{title}</h1>
        {subtitle && <p className="mt-1 max-w-[640px] text-[12px] leading-relaxed text-navy/50">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-navy/40">{label}</p>
        {Icon && <Icon className="h-3.5 w-3.5 text-navy/25" aria-hidden="true" />}
      </div>
      <p className="mt-2 font-heading text-[26px] leading-none tabular-nums text-navy">{value ?? "—"}</p>
      {hint && <p className="mt-1.5 text-[10.5px] text-navy/45">{hint}</p>}
    </Card>
  );
}

const TONES = {
  blue: "border-blue-200 bg-blue-50 text-blue-700",
  amber: "border-amber-200 bg-amber-50 text-amber-700",
  purple: "border-violet-200 bg-violet-50 text-violet-700",
  green: "border-emerald-200 bg-emerald-50 text-emerald-700",
  red: "border-red-200 bg-red-50 text-red-700",
  gray: "border-slate-200 bg-slate-50 text-slate-600",
};

const STATUS_TONE = {
  "case.new": "blue",
  "case.assessment": "blue",
  "case.awaiting_documents": "amber",
  "case.document_review": "amber",
  "case.investigation": "purple",
  "case.tracing": "purple",
  "case.report_preparation": "purple",
  "case.completed": "green",
  "case.closed": "gray",
  "doc.uploaded": "blue",
  "doc.in_review": "amber",
  "doc.accepted": "green",
  "doc.rejected": "red",
  "enq.new": "blue",
  "enq.contacted": "amber",
  "enq.assessed": "purple",
  "enq.converted": "green",
  "enq.closed": "gray",
  "find.client_reported": "gray",
  "find.documented": "blue",
  "find.verified": "purple",
  "find.confirmed_recovery": "green",
  "acct.active": "green",
  "acct.suspended": "red",
  "acct.planned": "amber",
  "acct.hidden": "gray",
};

export function StatusBadge({ namespace, value, className }) {
  const { t } = useI18n();
  const key = String(value || "").trim();
  if (!key) return null;
  const tone = STATUS_TONE[`${namespace}.${key}`] || "gray";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[2px] border px-1.5 py-[2px] text-[9.5px] font-medium uppercase tracking-[0.08em]",
        TONES[tone],
        className,
      )}
    >
      {t(`st.${namespace}.${key}`)}
    </span>
  );
}

export function DemoBadge() {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center rounded-[2px] border border-dashed border-amber-300 bg-amber-50 px-1.5 py-[2px] text-[9px] font-semibold uppercase tracking-[0.1em] text-amber-700">
      {t("dash.demo")}
    </span>
  );
}

export function ProgressBar({ value = 0 }) {
  const width = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy/10">
      <div className="h-full rounded-full bg-dash-red transition-all" style={{ width: `${width}%` }} />
    </div>
  );
}

export function Field({ label, hint, children, required }) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
          {label}
          {required && <span className="ml-1 text-dash-red">*</span>}
        </span>
      )}
      {children}
      {hint && <span className="mt-1 block text-[10.5px] leading-relaxed text-navy/40">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "h-9 w-full rounded-[3px] border border-input bg-white px-2.5 text-[12.5px] text-navy placeholder:text-navy/25 focus:border-navy/40 focus:outline-none focus:ring-2 focus:ring-navy/5";

export function Input(props) {
  return <input {...props} className={cn(inputClass, props.className)} />;
}

export function Select({ children, className, ...props }) {
  return (
    <select {...props} className={cn(inputClass, "pr-2", className)}>
      {children}
    </select>
  );
}

export function Textarea(props) {
  return (
    <textarea
      {...props}
      className={cn(inputClass, "min-h-[76px] py-2 leading-relaxed", props.className)}
    />
  );
}

export function Loading({ rows = 3 }) {
  const { t } = useI18n();
  return (
    <div className="space-y-2" role="status" aria-live="polite">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="h-11 animate-pulse rounded-[3px] bg-navy/5" />
      ))}
      <span className="sr-only">{t("dash.loading")}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="px-6 py-12 text-center">
      {Icon && (
        <span className="mx-auto grid h-10 w-10 place-items-center rounded-[3px] bg-navy/5">
          <Icon className="h-4 w-4 text-navy/40" aria-hidden="true" />
        </span>
      )}
      <p className="mt-3 font-heading text-[18px] text-navy">{title}</p>
      {body && <p className="mx-auto mt-1.5 max-w-[420px] text-[11.5px] leading-relaxed text-navy/45">{body}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({ onRetry }) {
  const { t } = useI18n();
  return (
    <div className="px-6 py-10 text-center">
      <p className="text-[12px] text-navy/60">{t("dash.error")}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={cn(btn.ghost, "mt-3")}>
          <RefreshCw className="h-3.5 w-3.5" />
          {t("dash.retry")}
        </button>
      )}
    </div>
  );
}

export function Spinner() {
  return <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />;
}

export function SavedNote({ show, label }) {
  if (!show) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
      <Check className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

export function ActivityFeed({ items, emptyLabel }) {
  if (!items?.length) return <p className="px-5 py-6 text-[11.5px] text-navy/45">{emptyLabel}</p>;
  return (
    <ol className="divide-y divide-dash-line">
      {items.map((item) => (
        <li key={item.id} className="flex gap-3 px-5 py-3">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-dash-red" />
          <div className="min-w-0">
            <p className="text-[12px] text-navy">{item.detail || item.action}</p>
            <p className="mt-0.5 text-[10.5px] text-navy/40">
              {item.actor_email} · {formatDate(item.created_date)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function formatDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

export function money(amount, currency = "EUR") {
  if (amount === null || amount === undefined || amount === "") return "—";
  const value = Number(amount);
  if (Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
}