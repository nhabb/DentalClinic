"use client";

import { useTranslation } from "@/lib/i18n";
import { SectionHeading } from "./SectionHeading";
import { SECTIONS } from "./site";

const ITEMS = ["i1", "i2", "i3", "i4", "i5"];

/** Who can see a clinic's records, said as plain facts: no icons, no badges. */
export function Security() {
  const { t } = useTranslation();
  return (
    <section id={SECTIONS.security} aria-labelledby="security-title" className="border-t border-ink-200 bg-ink-50 py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:px-8">
        <SectionHeading id="security-title" title={t("marketing.security.title")} intro={t("marketing.security.text")} className="lg:self-start" />

        <dl className="border-b border-ink-300">
          {ITEMS.map((key) => (
            <div key={key} className="grid gap-x-8 gap-y-1.5 border-t border-ink-300 py-5 sm:grid-cols-[13rem_minmax(0,1fr)]">
              <dt className="text-[15px] font-semibold text-ink-950">{t(`marketing.security.${key}Title`)}</dt>
              <dd className="text-[15px] leading-relaxed text-ink-600">{t(`marketing.security.${key}Text`)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
