import { LANGUAGES, useI18n } from "@/lib/i18n";

export function LanguageSwitcher({ className = "" }) {
  const { language, setLanguage } = useI18n();

  return (
    <div className={`flex items-center gap-2 ${className}`} role="group" aria-label="Language">
      {LANGUAGES.map((item) => {
        const isActive = item.code === language;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLanguage(item.code)}
            aria-pressed={isActive}
            className={`text-[10.5px] font-medium tracking-[0.1em] transition-colors ${
              isActive ? "text-white" : "text-white/35 hover:text-white/70"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}