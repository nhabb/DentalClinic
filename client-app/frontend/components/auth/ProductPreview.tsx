"use client";

import { MousePointerClick } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { CalendarPreview } from "@/components/auth/CalendarPreview";

/**
 * Beside the sign-in and sign-up forms on a wide screen: the appointments
 * page as a drawing that can be clicked, so the page shows what is behind
 * the form instead of a picture. Made-up names; nothing is sent.
 */
export function ProductPreview() {
  const { t } = useTranslation();
  return (
    <div>
      <p className="text-lg font-semibold text-ink-950">{t("login.previewTitle")}</p>
      <p className="mb-4 mt-1 inline-flex items-center gap-2 text-sm text-ink-600">
        <MousePointerClick className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />
        {t("marketing.hero.tryIt")}
      </p>
      <CalendarPreview compact interactive />
    </div>
  );
}
