"use client";

import { FaCheck } from "react-icons/fa";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Each language in its own name, so it can be found whatever the screen is in now. */
const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "ar", label: "العربية" },
] as const;

/** The signed-in staff member's language. It applies at once and is kept in this browser. */
export default function LanguageSettings() {
  const { t, language, setLanguage } = useTranslation();

  return (
    <SettingsSection title={t("common.language")} description={t("settings.languageDesc")}>
      <div role="radiogroup" aria-label={t("common.language")} className="grid gap-3 sm:grid-cols-3">
        {LANGUAGES.map((l) => {
          const selected = l.value === language;
          return (
            <button
              key={l.value}
              type="button"
              role="radio"
              aria-checked={selected}
              lang={l.value}
              onClick={() => setLanguage(l.value)}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-4 py-3 text-start text-sm font-medium transition-colors",
                selected ? "border-brand-500 text-ink-900 ring-1 ring-brand-500" : "border-ink-200 text-ink-700 hover:border-ink-300",
              )}
            >
              <span className="flex-1">{l.label}</span>
              {selected && <FaCheck aria-hidden className="size-3 text-brand-600" />}
            </button>
          );
        })}
      </div>
    </SettingsSection>
  );
}
