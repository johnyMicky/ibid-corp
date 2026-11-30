import { useI18n } from "@/lib/i18n";

function scorePassword(password) {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(4, Math.max(1, score));
}

const BAR_COLORS = ["bg-brand", "bg-amber-500", "bg-lime-600", "bg-emerald-600"];

export function PasswordStrength({ password }) {
  const { t } = useI18n();
  if (!password) return null;

  const score = scorePassword(password);
  const labels = [
    t("auth.strengthWeak"),
    t("auth.strengthFair"),
    t("auth.strengthGood"),
    t("auth.strengthStrong"),
  ];

  return (
    <div className="mt-2">
      <div className="flex gap-1" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className={`h-[3px] flex-1 rounded-full ${index < score ? BAR_COLORS[score - 1] : "bg-border"}`}
          />
        ))}
      </div>
      <p className="mt-1.5 text-[10px] text-navy/45">
        {t("auth.passwordStrength")}:{" "}
        <span className="font-medium text-navy/70">{labels[score - 1]}</span>
      </p>
    </div>
  );
}