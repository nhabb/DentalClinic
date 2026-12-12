"use client";

import { useTranslation, type Language } from "@/lib/i18n";

const OPTIONS: { code: Language; label: string; name: string }[] = [
  { code: "en", label: "EN", name: "English" },
  { code: "fr", label: "FR", name: "Français" },
  { code: "ar", label: "ع", name: "العربية" },
];

export function LanguagePicker({ tone }: { tone: "onDark" | "onLight" }) {
  const { language, setLanguage, t } = useTranslation();
  const frame = tone === "onDark" ? "border-white/15 bg-white/5" : "border-ink-200 bg-white";
  return (
    <div role="group" aria-label={t("marketing.nav.language")} className={`inline-flex w-fit items-center rounded-full border p-0.5 ${frame}`} dir="ltr">
      {OPTIONS.map((o) => {
        const active = o.code === language;
        const colours = active
          ? tone === "onDark"
            ? "bg-white text-ink-900"
            : "bg-ink-900 text-white"
          : tone === "onDark"
            ? "text-white/70 hover:text-white"
            : "text-ink-500 hover:text-ink-900";
        return (
          <button
            key={o.code}
            type="button"
            lang={o.code}
            title={o.name}
            aria-pressed={active}
            onClick={() => setLanguage(o.code)}
            className={`h-7 min-w-8 rounded-full px-2 text-xs font-semibold transition ${colours}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
