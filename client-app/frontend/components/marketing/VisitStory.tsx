"use client";

import type { ComponentType } from "react";
import { useTranslation } from "@/lib/i18n";
import { SectionHeading } from "./SectionHeading";
import { SECTIONS } from "./site";
import { BillingVisual, ChartVisual, RoomsVisual, WhatsAppVisual } from "./FeatureVisuals";

/** Each moment of the visit, and the drawing of the screen it happens on (when it has one). */
const STEPS: { key: string; Visual?: ComponentType }[] = [
  { key: "s1" },
  { key: "s2", Visual: WhatsAppVisual },
  { key: "s3", Visual: RoomsVisual },
  { key: "s4", Visual: ChartVisual },
  { key: "s5", Visual: BillingVisual },
  { key: "s6" },
];

/**
 * How it works, told as one patient's visit with times, like a page of the
 * day book: what the desk and the dentist do in Basmaflow, and what the
 * patient receives. Concrete on purpose; every step is something the product
 * does today.
 */
export function VisitStory() {
  const { t } = useTranslation();
  const s = (key: string) => t(`marketing.story.${key}`);
  return (
    <section id={SECTIONS.flow} aria-labelledby="story-title" className="bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="story-title" title={s("title")} intro={s("intro")} />

        <ol className="mt-14 border-b border-ink-200">
          {STEPS.map(({ key, Visual }) => (
            <li
              key={key}
              className="grid gap-x-10 gap-y-4 border-t border-ink-200 py-8 md:grid-cols-[9rem_minmax(0,1fr)] lg:grid-cols-[9rem_minmax(0,1fr)_minmax(0,24rem)]"
            >
              <p className="text-sm font-semibold tabular-nums text-brand-700">{s(`${key}When`)}</p>
              <div className="max-w-xl">
                <h3 className="text-lg font-semibold text-ink-950">{s(`${key}Title`)}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-600">{s(`${key}Text`)}</p>
              </div>
              {Visual ? (
                <div className="h-64 md:col-start-2 lg:col-start-auto">
                  <Visual />
                </div>
              ) : (
                <div className="hidden lg:block" />
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
