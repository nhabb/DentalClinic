"use client";

import { useTranslation } from "@/lib/i18n";
import { DemoLink, TrialButton } from "./CtaButtons";

/** The last word before the footer: what signing up involves, and the two ways to start. */
export function FinalCta() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="final-title" className="border-t border-ink-200 bg-brand-50">
      <div className="mx-auto grid max-w-6xl items-end gap-8 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16 lg:px-8">
        <div className="max-w-2xl">
          <h2 id="final-title" className="font-display text-3xl font-normal leading-[1.15] tracking-tight text-ink-950 sm:text-[2.5rem]">
            {t("marketing.final.title")}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-700 sm:text-lg">{t("marketing.final.text")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <TrialButton />
          <DemoLink />
        </div>
      </div>
    </section>
  );
}
