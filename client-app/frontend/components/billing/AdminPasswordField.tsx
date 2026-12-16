"use client";

import { FaLock } from "react-icons/fa";
import { FormField, inputClass } from "@/components/ui/FormField";
import { useTranslation } from "@/lib/i18n";

/**
 * The clinic admin's own password, asked again when money already received
 * moves: cancelling or replacing an invoice that has money on it. Who counts
 * as an admin is the API's rule alone; the field is shown to everyone and the
 * API's refusal is repeated in place.
 */
export function AdminPasswordField({
  value,
  onChange,
  onEnter,
}: {
  value: string;
  onChange: (value: string) => void;
  onEnter?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="space-y-2 rounded-xl border border-ink-200 bg-ink-50/60 px-3 py-3">
      <p className="flex items-start gap-2 text-xs text-ink-700">
        <FaLock className="mt-0.5 shrink-0 text-ink-400" aria-hidden />
        <span>{t("monPassword.adminNote")}</span>
      </p>
      <FormField label={t("monPassword.adminLabel")}>
        <input
          type="password"
          autoComplete="current-password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onEnter?.();
          }}
          placeholder={t("monPassword.placeholder")}
          className={inputClass}
        />
      </FormField>
    </div>
  );
}
