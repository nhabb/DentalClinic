"use client";

import { Plus } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useSignupsOpen } from "@/lib/useSignupsOpen";
import { SectionHeading } from "./SectionHeading";
import { SECTIONS } from "./site";

const QUESTIONS = ["1", "2", "3", "4", "5", "6"];

/* <details> so every answer is in the page for search engines and works
 * without JavaScript. */
export function Faq({ num = "06" }: { num?: string }) {
  const { t } = useTranslation();
  // While sign-ups are closed there is no free trial to promise.
  const signupsOpen = useSignupsOpen();
  const answer = (n: string) =>
    n === "6" && signupsOpen === false ? t("marketing.faq.a6Closed") : t(`marketing.faq.a${n}`);
  return (
    <section id={SECTIONS.faq} className="scroll-mt-20 bg-ink-50/60 py-28 sm:py-40">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeading num={num} eyebrow={t("marketing.faq.eyebrow")} title={t("marketing.faq.title")} />
        <div data-reveal className="mt-16 border-b border-ink-200">
          {QUESTIONS.map((n) => (
            <details key={n} className="group border-t border-ink-200 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-start font-display text-lg text-ink-950 transition-colors hover:text-brand-700 sm:text-xl">
                {t(`marketing.faq.q${n}`)}
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ring-ink-200 transition-all duration-300 group-open:rotate-45 group-open:bg-ink-950 group-open:text-white group-open:ring-ink-950">
                  <Plus className="h-4 w-4" aria-hidden />
                </span>
              </summary>
              <p className="max-w-2xl pb-7 pe-14 text-[15px] leading-relaxed text-ink-500">{answer(n)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
