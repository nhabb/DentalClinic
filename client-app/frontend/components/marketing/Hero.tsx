"use client";

import { useTranslation } from "@/lib/i18n";
import { DemoLink, TrialButton } from "./CtaButtons";
import { ProductMockup } from "./ProductMockup";

/**
 * What Basmaflow does, in one sentence and a paragraph, the free trial and a
 * quieter way to see it first; then the appointments page, shown flat with a
 * caption that says how to read it.
 */
export function Hero() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="hero-title" className="bg-white">
      <div className="mx-auto max-w-6xl px-4 pb-14 pt-14 sm:px-6 sm:pb-16 sm:pt-20 lg:px-8 lg:pt-24">
        <h1
          id="hero-title"
          className="max-w-3xl font-display text-[2.4rem] font-normal leading-[1.08] tracking-tight text-ink-950 sm:text-5xl lg:text-[3.5rem]"
        >
          {t("marketing.hero.title")}
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-600">{t("marketing.hero.subtitle")}</p>
        <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
          <TrialButton />
          <DemoLink />
        </div>
        <p className="mt-4 text-sm text-ink-500">{t("marketing.cta.trialNote")}</p>
      </div>

      <figure className="border-t border-ink-200 bg-ink-50">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-12 lg:px-8">
          <ProductMockup />
          <figcaption className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-500">{t("marketing.hero.caption")}</figcaption>
        </div>
      </figure>
    </section>
  );
}
