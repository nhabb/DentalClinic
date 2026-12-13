"use client";

import { useState } from "react";
import { CheckCheck } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { SectionHeading } from "./SectionHeading";

/* The same reminder in the two languages WhatsApp reminders are written in,
 * switched by the visitor. Each message keeps its own direction whatever the
 * page's language. The wording is the reminder's default (the API's
 * reminder-kinds.ts), filled in with the story's made-up appointment. */
const LANGS = [
  { code: "ar", label: "العربية", dir: "rtl", key: "sampleAr" },
  { code: "en", label: "English", dir: "ltr", key: "sampleEn" },
] as const;

const POINTS = ["p1", "p2", "p3"];

export function MadeForRegion() {
  const { t, language } = useTranslation();
  // Start on the other language than the page's, so the switch is seen doing something.
  const [index, setIndex] = useState(language === "ar" ? 1 : 0);
  const lang = LANGS[index];

  return (
    <section aria-labelledby="region-title" className="border-t border-ink-200 bg-white py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl items-start gap-14 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-20 lg:px-8">
        <div>
          <SectionHeading id="region-title" title={t("marketing.region.title")} intro={t("marketing.region.text")} />
          <ul className="mt-8 max-w-2xl divide-y divide-ink-200 border-y border-ink-200">
            {POINTS.map((p) => (
              <li key={p} className="py-4 text-[15px] leading-relaxed text-ink-700">
                {t(`marketing.region.${p}`)}
              </li>
            ))}
          </ul>
        </div>

        <figure className="w-full max-w-sm">
          <div role="group" aria-label={t("marketing.region.switchLabel")} className="flex gap-1 border-b border-ink-200" dir="ltr">
            {LANGS.map((l, i) => (
              <button
                key={l.code}
                type="button"
                lang={l.code}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
                className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                  i === index ? "border-ink-950 text-ink-950" : "border-transparent text-ink-500 hover:text-ink-900"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          {/* The chat as the patient sees it: from the clinic's own number. */}
          <div className="mt-5 overflow-hidden rounded-xl border border-ink-200 bg-ink-50">
            <div className="flex items-center gap-2.5 border-b border-ink-200 bg-white px-4 py-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-leaf-600 text-xs font-semibold text-white">
                {t("marketing.mock.clinic").charAt(0)}
              </span>
              <p className="text-sm font-semibold text-ink-900">{t("marketing.mock.clinic")}</p>
            </div>
            <div className="min-h-[14rem] p-4" lang={lang.code} dir={lang.dir}>
              <div className="max-w-[92%] rounded-lg rounded-ss-none bg-white px-3.5 py-3 text-[14px] leading-relaxed text-ink-800 ring-1 ring-ink-200">
                {t(`marketing.region.${lang.key}`)}
                <span className="mt-1.5 flex items-center justify-end gap-1 text-[11px] text-ink-500" dir="ltr">
                  18:00
                  <CheckCheck className="h-3.5 w-3.5 text-brand-500" aria-hidden />
                </span>
              </div>
            </div>
          </div>
          <figcaption className="mt-3 text-sm text-ink-500">{t("marketing.region.caption")}</figcaption>
        </figure>
      </div>
    </section>
  );
}
