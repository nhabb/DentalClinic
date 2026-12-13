"use client";

import { ChevronDown } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { SectionHeading } from "./SectionHeading";
import { SECTIONS } from "./site";

const QUESTIONS = ["1", "2", "3", "4", "5", "6"];

/* <details> so every answer is in the page for search engines and works
 * without JavaScript. */
export function Faq() {
  const { t } = useTranslation();
  return (
    <section id={SECTIONS.faq} aria-labelledby="faq-title" className="border-t border-ink-200 bg-white py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-20 lg:px-8">
        <SectionHeading id="faq-title" title={t("marketing.faq.title")} />
        <div className="border-b border-ink-200">
          {QUESTIONS.map((n) => (
            <details key={n} className="group border-t border-ink-200 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-start text-base font-semibold text-ink-950 transition-colors hover:text-brand-700 sm:text-[17px]">
                {t(`marketing.faq.q${n}`)}
                <ChevronDown className="h-5 w-5 shrink-0 text-ink-400 transition-transform duration-200 group-open:rotate-180" aria-hidden />
              </summary>
              <p className="max-w-2xl pb-6 pe-10 text-[15px] leading-relaxed text-ink-600">{t(`marketing.faq.a${n}`)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
