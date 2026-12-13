"use client";

import { useTranslation, type Language } from "@/lib/i18n";

const OPTIONS: { code: Language; label: string; name: string }[] = [
  { code: "en", label: "EN", name: "English" },
  { code: "fr", label: "FR", name: "Français" },
  { code: "ar", label: "ع", name: "العربية" },
];

/**
 * Three small buttons, the current language underlined. On a public page
 * whose address carries the language, choosing one goes to that page in the
 * other language (LanguageScope); elsewhere it changes the saved language.
 */
export function LanguagePicker() {
  const { language, setLanguage, t } = useTranslation();
  return (
    <div role="group" aria-label={t("marketing.nav.language")} className="inline-flex items-center gap-1" dir="ltr">
      {OPTIONS.map((o) => {
        const active = o.code === language;
        return (
          <button
            key={o.code}
            type="button"
            lang={o.code}
            title={o.name}
            aria-pressed={active}
            onClick={() => setLanguage(o.code)}
            className={`h-8 min-w-8 rounded-md px-1.5 text-xs font-semibold transition-colors ${
              active ? "text-ink-950 underline decoration-2 underline-offset-[6px]" : "text-ink-500 hover:bg-ink-100 hover:text-ink-900"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
