"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { localePath } from "@/lib/i18n/locale-routes";
import { useTranslation } from "@/lib/i18n";
import type { PagePath } from "./seo/paths";
import { SectionHeading } from "./SectionHeading";
import { SECTIONS } from "./site";

/** Every part of the product, in the order a clinic meets them; `page` is its own page, when it has one. */
const ITEMS: { key: string; page?: PagePath }[] = [
  { key: "appointments", page: "/features/appointments" },
  { key: "reminders", page: "/features/whatsapp-reminders" },
  { key: "chart", page: "/features/dental-chart" },
  { key: "billing", page: "/features/billing" },
  { key: "rooms", page: "/features/rooms" },
  { key: "lab", page: "/features/lab-cases" },
  { key: "branches", page: "/features/branches-and-roles" },
  { key: "expenses" },
  { key: "stock" },
  { key: "assistant" },
];

/**
 * What is in Basmaflow, as a plain index: each part's name and what it does
 * in a sentence or two, the name leading to its own page. This is also how
 * the home page links every feature page (search engines follow it).
 */
export function FeatureIndex() {
  const { t, language } = useTranslation();
  const k = (key: string) => t(`marketing.index.${key}`);
  return (
    <section id={SECTIONS.features} aria-labelledby="index-title" className="border-t border-ink-200 bg-ink-50 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="index-title" title={k("title")} intro={k("intro")} />

        <dl className="mt-12 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
          {ITEMS.map(({ key, page }) => (
            <div key={key} className="border-t border-ink-300 py-6">
              <dt className="text-base font-semibold text-ink-950">
                {page ? (
                  <Link
                    href={localePath(language, page)}
                    className="group inline-flex items-center gap-1.5 underline-offset-4 hover:text-brand-700 hover:underline"
                  >
                    {k(`${key}Name`)}
                    <ArrowRight className="h-4 w-4 text-ink-400 transition-colors group-hover:text-brand-700 rtl:rotate-180" aria-hidden />
                  </Link>
                ) : (
                  k(`${key}Name`)
                )}
              </dt>
              <dd className="mt-2 text-[15px] leading-relaxed text-ink-600">{k(`${key}Text`)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
