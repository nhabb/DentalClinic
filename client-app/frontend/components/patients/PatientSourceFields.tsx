"use client";

import Link from "next/link";
import { useClinicList } from "@/lib/useClinicList";
import { useTranslation } from "@/lib/i18n";

/**
 * How the patient found the clinic: a source from the clinic's own list
 * (Settings → Lists → Patient sources), chosen from a drop-down, and free
 * words for who or which campaign. A source the clinic has since hidden still shows on a file
 * that has it, so editing never drops it by accident.
 */
export function PatientSourceFields({
  source,
  detail,
  onSource,
  onDetail,
}: {
  source: string;
  detail: string;
  onSource: (key: string) => void;
  onDetail: (detail: string) => void;
}) {
  const { t } = useTranslation();
  const items = useClinicList("patient-sources", { includeHidden: true });
  const offered = (items ?? []).filter((i) => i.is_active || i.key === source);

  const field =
    "w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30";

  return (
    <div className="space-y-3">
      <select
        aria-label={t("patientSource.label")}
        value={source}
        onChange={(e) => onSource(e.target.value)}
        disabled={items === null}
        className={field}
      >
        <option value="">{items === null ? t("common.loading") : t("patientSource.notAsked")}</option>
        {offered.map((i) => (
          <option key={i.key} value={i.key}>
            {i.label}
          </option>
        ))}
      </select>
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">{t("patientSource.details")}</label>
        <input
          type="text"
          value={detail}
          maxLength={120}
          onChange={(e) => onDetail(e.target.value)}
          placeholder={t("patientSource.detailsPlaceholder")}
          className={field}
        />
        <p className="mt-1 text-xs text-ink-500">
          {t("patientSource.ownList")}{" "}
          <Link href="/admin/settings/lists?tab=sources" className="font-medium text-brand-700 hover:underline">
            {t("patientSource.editInSettings")}
          </Link>
        </p>
      </div>
    </div>
  );
}
