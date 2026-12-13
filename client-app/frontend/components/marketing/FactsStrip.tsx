"use client";

import { useTranslation } from "@/lib/i18n";

const FACTS = ["languages", "whatsapp", "numbers", "isolation"];

/** Four plain facts on one line, then the name: a quiet pause after the hero. */
export function FactsStrip() {
  const { t } = useTranslation();
  return (
    <section className="bg-white pb-28 pt-8 sm:pb-40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ul data-reveal className="mx-auto grid max-w-6xl gap-4 text-center sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
          {FACTS.map((key, i) => (
            <li key={key} className={`px-6 text-sm leading-relaxed text-ink-500 ${i > 0 ? "lg:border-s lg:border-ink-200" : ""}`}>
              {t(`marketing.facts.${key}`)}
            </li>
          ))}
        </ul>

        <figure data-reveal className="mx-auto mt-28 max-w-3xl text-center sm:mt-36">
          <p className="font-display text-7xl sm:text-8xl" lang="ar" dir="rtl">
            <span className="bg-gradient-to-r from-brand-500 to-leaf-400 bg-clip-text text-transparent">بسمة</span>
          </p>
          <figcaption className="mt-8 font-display text-2xl font-normal leading-snug text-ink-700 sm:text-[2.1rem] sm:leading-[1.3]">
            {t("marketing.name.line")}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
