"use client";

import { useMemo } from "react";
import type { CountryCode } from "libphonenumber-js";
import { useTranslation } from "@/lib/i18n";
import { CountryPicker, countryOptions } from "@/components/ui/CountryPicker";

/**
 * A country kept as its English name ("Lebanon"), chosen from the list with
 * flags and names in the page's language. The name in English keeps the
 * stored value the same whatever language picked it, readable on the file
 * and by the reminder rules. A value kept from before that is no country's
 * name ("Lebanese") still shows, until another is chosen.
 */
export function CountryNameField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (name: string) => void;
  placeholder?: string;
}) {
  const { t, language } = useTranslation();
  const english = useMemo(() => countryOptions("en"), []);
  const code = useMemo(() => {
    const v = value.trim().toLowerCase();
    return (english.find((o) => o.name.toLowerCase() === v)?.code ?? null) as CountryCode | null;
  }, [english, value]);

  return (
    <div className="space-y-1">
      <CountryPicker
        value={code}
        onChange={(c) => onChange(english.find((o) => o.code === c)?.name ?? c)}
        locale={language}
        placeholder={value && !code ? value : (placeholder ?? t("phone.chooseCountry"))}
        label={t("phone.country")}
        searchPlaceholder={t("phone.searchCountryName")}
        emptyText={t("phone.noCountry")}
      />
      {value && !code && (
        <p className="text-xs text-ink-500">{t("phone.keptAsTyped")}</p>
      )}
    </div>
  );
}
