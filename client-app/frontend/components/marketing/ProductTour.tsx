"use client";

import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight, Pause, Play } from "lucide-react";
import { localePath } from "@/lib/i18n/locale-routes";
import type { PagePath } from "./seo/paths";
import { useTranslation } from "@/lib/i18n";
import { SectionHeading } from "./SectionHeading";
import { SECTIONS } from "./site";
import { AiVisual, BillingVisual, CalendarVisual, ChartVisual, LabVisual, RoomsVisual, WhatsAppVisual } from "./FeatureVisuals";

const ITEMS: { key: string; Visual: ComponentType }[] = [
  { key: "calendar", Visual: CalendarVisual },
  { key: "chart", Visual: ChartVisual },
  { key: "billing", Visual: BillingVisual },
  { key: "whatsapp", Visual: WhatsAppVisual },
  { key: "rooms", Visual: RoomsVisual },
  { key: "lab", Visual: LabVisual },
  { key: "ai", Visual: AiVisual },
];

/** The page that tells more about each part (the assistant has none yet). */
const PAGE_OF: Record<string, PagePath | undefined> = {
  calendar: "/features/appointments",
  chart: "/features/dental-chart",
  billing: "/features/billing",
  whatsapp: "/features/whatsapp-reminders",
  rooms: "/features/rooms",
  lab: "/features/lab-cases",
};

/** How long each part of the product stays on screen before the next. */
const DURATION_MS = 7000;

/**
 * One part of the product at a time: a list of tabs beside a large picture.
 * It moves on by itself while on screen (the progress line's animationend
 * advances it), pauses under the pointer or keyboard focus, and has a pause
 * button. With reduced motion it never moves on its own.
 */
export function ProductTour() {
  const { t, language } = useTranslation();
  const [active, setActive] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const select = (i: number) => {
    setActive(i);
    setCycle((c) => c + 1);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (active + step + ITEMS.length) % ITEMS.length;
    select(next);
    tabRefs.current[next]?.focus();
  };

  const paused = userPaused || held || !onScreen;

  return (
    <section ref={sectionRef} id={SECTIONS.features} className="scroll-mt-20 bg-white pb-28 sm:pb-40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          num="01"
          align="start"
          eyebrow={t("marketing.features.eyebrow")}
          title={t("marketing.features.title")}
          subtitle={t("marketing.features.subtitle")}
        />

        <div
          className={`mt-16 grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 ${paused ? "mk-paused" : ""}`}
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
        >
          <div>
            <div role="tablist" aria-orientation="vertical" aria-label={t("marketing.features.eyebrow")} onKeyDown={onKeyDown}>
              {ITEMS.map((item, i) => {
                const isActive = i === active;
                return (
                  <button
                    key={item.key}
                    ref={(el) => {
                      tabRefs.current[i] = el;
                    }}
                    id={`tour-tab-${item.key}`}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    aria-controls="tour-panel"
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => select(i)}
                    className="group relative block w-full border-t border-ink-200 py-5 text-start focus-visible:outline-none"
                  >
                    {isActive && (
                      <span
                        key={cycle}
                        aria-hidden
                        className="mk-progress absolute inset-x-0 -top-px h-px bg-ink-950"
                        style={{ "--mk-duration": `${DURATION_MS}ms` } as CSSProperties}
                        onAnimationEnd={() => select((active + 1) % ITEMS.length)}
                      />
                    )}
                    <span className="flex items-baseline gap-5">
                      <span className={`w-6 shrink-0 text-xs tabular-nums transition-colors ${isActive ? "text-brand-600" : "text-ink-300"}`}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={`font-display text-xl transition-colors duration-300 sm:text-2xl ${
                          isActive ? "text-ink-950" : "text-ink-400 group-hover:text-ink-700"
                        } group-focus-visible:underline`}
                      >
                        {t(`marketing.features.${item.key}Title`)}
                      </span>
                    </span>
                    <span
                      className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${
                        isActive ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <span className="overflow-hidden">
                        <span className="block max-w-md ps-11 pt-3 text-[15px] leading-relaxed text-ink-500">
                          {t(`marketing.features.${item.key}Text`)}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              className="mt-6 inline-flex items-center gap-2 rounded-full px-1 text-xs font-medium text-ink-400 transition-colors hover:text-ink-900"
            >
              {userPaused ? <Play className="h-3.5 w-3.5" aria-hidden /> : <Pause className="h-3.5 w-3.5" aria-hidden />}
              {userPaused ? t("marketing.tour.play") : t("marketing.tour.pause")}
            </button>
          </div>

          <div
            id="tour-panel"
            role="tabpanel"
            aria-labelledby={`tour-tab-${ITEMS[active].key}`}
            className="relative h-[22rem] overflow-hidden rounded-[2rem] bg-gradient-to-br from-ink-50 via-white to-brand-50/70 ring-1 ring-ink-200/70 sm:h-[30rem] lg:sticky lg:top-28 lg:h-[34rem]"
          >
            <div aria-hidden className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[radial-gradient(closest-side,rgb(65_168_173/0.18),transparent)]" />
            <div aria-hidden className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-[radial-gradient(closest-side,rgb(59_130_246/0.14),transparent)]" />
            {ITEMS.map(({ key, Visual }, i) => (
              <div
                key={key}
                aria-hidden={i !== active}
                className={`absolute inset-0 flex items-center justify-center p-5 transition-all duration-700 ease-out sm:p-10 ${
                  i === active ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
                }`}
              >
                <div className="h-[17.5rem] w-full max-w-[27.5rem] rounded-2xl bg-white shadow-[0_40px_80px_-30px_rgb(30_37_51/0.35)] sm:[zoom:1.2] lg:[zoom:1.3]">
                  <Visual />
                </div>
              </div>
            ))}
            {PAGE_OF[ITEMS[active].key] && (
              <Link
                href={localePath(language, PAGE_OF[ITEMS[active].key]!)}
                className="absolute bottom-5 start-5 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-ink-900 shadow-sm ring-1 ring-ink-200 backdrop-blur transition-colors hover:bg-white"
              >
                {t("marketing.tour.learnMore")}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
