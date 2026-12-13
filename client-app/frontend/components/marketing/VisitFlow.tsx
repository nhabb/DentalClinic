"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "@/lib/i18n";
import { SectionHeading } from "./SectionHeading";
import { SECTIONS } from "./site";

const STEPS = ["s1", "s2", "s3", "s4", "s5", "s6"];

/**
 * How far the steps have scrolled through the screen, 0 to 1: the line fills
 * and each step lights up as the visitor reads down. Without motion it is
 * simply full.
 */
function useScrollProgress(target: React.RefObject<HTMLElement | null>) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setProgress(1);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      setProgress(Math.max(0, Math.min(1, (vh * 0.8 - r.top) / (r.height + vh * 0.3))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [target]);
  return progress;
}

export function VisitFlow() {
  const { t } = useTranslation();
  const listRef = useRef<HTMLOListElement>(null);
  const progress = useScrollProgress(listRef);
  const reached = (i: number) => progress > 0 && progress >= i / (STEPS.length - 1) - 0.02;

  return (
    <section id={SECTIONS.flow} className="scroll-mt-20 bg-ink-50/60 py-28 sm:py-40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading num="03" eyebrow={t("marketing.flow.eyebrow")} title={t("marketing.flow.title")} />

        <ol ref={listRef} className="relative mt-20 grid gap-12 lg:grid-cols-6 lg:gap-6">
          {/* The thread through the visit: across on large screens, down on small ones. */}
          <span aria-hidden className="absolute inset-x-[8.33%] top-6 hidden h-px bg-ink-200 lg:block" />
          <span
            aria-hidden
            className="absolute inset-x-[8.33%] top-6 hidden h-px origin-left bg-gradient-to-r from-brand-500 to-leaf-400 transition-transform duration-300 ease-out rtl:origin-right lg:block"
            style={{ transform: `scaleX(${progress})` }}
          />
          <span aria-hidden className="absolute bottom-6 start-6 top-6 w-px bg-ink-200 lg:hidden" />
          <span
            aria-hidden
            className="absolute bottom-6 start-6 top-6 w-px origin-top bg-gradient-to-b from-brand-500 to-leaf-400 transition-transform duration-300 ease-out lg:hidden"
            style={{ transform: `scaleY(${progress})` }}
          />

          {STEPS.map((key, i) => {
            const on = reached(i);
            return (
              <li key={key} className="relative flex gap-6 lg:flex-col lg:items-center lg:gap-7 lg:text-center">
                <span
                  className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-display text-base tabular-nums ring-1 transition-all duration-500 ${
                    on ? "bg-ink-950 text-white shadow-[0_10px_30px_-10px_rgb(37_99_235/0.6)] ring-ink-950" : "bg-white text-ink-400 ring-ink-200"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className={`pt-2 transition-opacity duration-500 lg:pt-0 ${on ? "opacity-100" : "opacity-50"}`}>
                  <h3 className="font-display text-xl font-medium text-ink-950">{t(`marketing.flow.${key}Title`)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-500">{t(`marketing.flow.${key}Text`)}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
