"use client";

import { useEffect, useState } from "react";
import { Check, CheckCheck } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { BrandMark } from "@/components/brand/BrandMark";
import { SectionHeading } from "./SectionHeading";

/* The same reminder in the two languages reminders are sent in (the patient's
 * file says which), switched live. Each message keeps its own direction
 * whatever the page language, which is the point made. The patient's answer is
 * a thumbs-up, not a code: Basmaflow does not read replies. */
const LANGS = [
  { code: "ar", label: "العربية", dir: "rtl", key: "sampleAr", reply: "👍" },
  { code: "en", label: "English", dir: "ltr", key: "sampleEn", reply: "👍" },
] as const;

export function MadeForRegion() {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);

  // Cycles by itself until someone picks a language.
  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % LANGS.length), 3800);
    return () => window.clearInterval(id);
  }, [auto]);

  const lang = LANGS[index];
  const points = ["p1", "p2", "p3", "p4"];

  return (
    <section className="relative isolate overflow-hidden bg-ink-950 py-28 text-white sm:py-40">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -bottom-48 left-[15%] h-[36rem] w-[36rem] bg-[radial-gradient(closest-side,rgb(40_141_147/0.22),transparent)]" />
        <div className="absolute -top-40 right-[-6rem] h-[34rem] w-[34rem] bg-[radial-gradient(closest-side,rgb(37_99_235/0.32),transparent)]" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-16 px-4 sm:px-6 lg:grid-cols-2 lg:gap-24 lg:px-8">
        <div>
          <SectionHeading
            num="04"
            tone="onDark"
            align="start"
            eyebrow={t("marketing.region.eyebrow")}
            title={t("marketing.region.title")}
            subtitle={t("marketing.region.text")}
          />
          <ul data-reveal className="mt-10 space-y-4">
            {points.map((p) => (
              <li key={p} className="flex gap-3.5 text-[15px] leading-relaxed text-white/75">
                <Check className="mt-1 h-4 w-4 shrink-0 text-leaf-300" aria-hidden />
                {t(`marketing.region.${p}`)}
              </li>
            ))}
          </ul>
        </div>

        <div data-reveal className="mx-auto w-full max-w-sm">
          <div role="tablist" aria-label={t("marketing.region.switchLabel")} className="mx-auto flex w-fit rounded-full border border-white/15 bg-white/5 p-1" dir="ltr">
            {LANGS.map((l, i) => (
              <button
                key={l.code}
                type="button"
                role="tab"
                lang={l.code}
                aria-selected={i === index}
                onClick={() => {
                  setIndex(i);
                  setAuto(false);
                }}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-300 ${
                  i === index ? "bg-white text-ink-950" : "text-white/60 hover:text-white"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          {/* A phone showing the chat. */}
          <div className="mt-8 rounded-[2.6rem] border border-white/10 bg-white/[0.04] p-2.5 shadow-[0_50px_100px_-30px_rgb(0_0_0/0.8)]">
            <div className="overflow-hidden rounded-[2.1rem] bg-ink-50">
              <div className="flex items-center gap-3 bg-ink-900 px-5 pb-4 pt-6 text-white" dir="ltr" lang="en">
                <BrandMark className="h-9 w-9" />
                <div>
                  <p className="text-sm font-semibold">Basmaflow</p>
                  <p className="text-[11px] text-white/50">WhatsApp</p>
                </div>
              </div>
              <div key={lang.code} className="mk-rise flex min-h-[15rem] flex-col gap-3 p-5" lang={lang.code} dir={lang.dir}>
                <div className="max-w-[88%] rounded-2xl rounded-ss-md bg-white px-4 py-3 text-[15px] leading-relaxed text-ink-800 shadow-sm">
                  {t(`marketing.region.${lang.key}`)}
                  <span className="mt-1 block text-end text-[10px] text-ink-400" dir="ltr">18:00</span>
                </div>
                <div
                  className="mk-rise ms-auto flex items-end gap-1.5 rounded-2xl rounded-se-md bg-leaf-100 px-4 py-2.5 text-[15px] font-semibold text-leaf-900"
                  style={{ animationDelay: "500ms" }}
                >
                  {lang.reply}
                  <CheckCheck className="mb-0.5 h-3.5 w-3.5 text-brand-500" aria-hidden />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
