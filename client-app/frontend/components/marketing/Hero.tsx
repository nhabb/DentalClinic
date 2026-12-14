"use client";

import { useEffect, useRef } from "react";
import { useTranslation } from "@/lib/i18n";
import { DemoLink, TrialButton } from "./CtaButtons";
import { useSignupsOpen } from "@/lib/useSignupsOpen";
import { ProductMockup } from "./ProductMockup";

function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute -top-72 left-1/2 h-[56rem] w-[72rem] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(37_99_235/0.42),transparent)]" />
      <div className="absolute left-[-8rem] top-[28rem] h-[36rem] w-[36rem] bg-[radial-gradient(closest-side,rgb(40_141_147/0.22),transparent)]" />
      {/* A soft light that follows the cursor (set by Hero). */}
      <div className="absolute inset-0 bg-[radial-gradient(640px_circle_at_var(--mx,50%)_var(--my,25%),rgb(147_197_253/0.09),transparent_45%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.035)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black_30%,transparent_100%)]" />
      {/* The product picture sits across the edge into the white section below. */}
      <div className="absolute inset-x-0 bottom-0 h-36 bg-white sm:h-56" />
    </div>
  );
}

/**
 * The pointer moves a soft light over the backdrop and tilts the product
 * picture a few degrees, its floating cards riding in front of it. Off for
 * touch screens and for people who ask for reduced motion.
 */
function usePointerDepth(section: React.RefObject<HTMLElement | null>, tilt: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const host = section.current;
    const card = tilt.current;
    if (!host || !card) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = host.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        host.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        host.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        card.style.setProperty("--rx", `${((0.5 - y) * 5).toFixed(2)}deg`);
        card.style.setProperty("--ry", `${((x - 0.5) * 7).toFixed(2)}deg`);
      });
    };
    const onLeave = () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, [section, tilt]);
}

export function Hero() {
  const { t } = useTranslation();
  const signupsOpen = useSignupsOpen();
  const sectionRef = useRef<HTMLElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  usePointerDepth(sectionRef, tiltRef);

  return (
    <section ref={sectionRef} className="relative isolate overflow-hidden bg-ink-950 pb-20 pt-36 text-white sm:pb-28 sm:pt-48">
      <Backdrop />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <p className="mk-rise text-xs font-semibold uppercase tracking-[0.28em] text-leaf-300">{t("marketing.hero.eyebrow")}</p>

          <h1
            className="mk-rise mt-7 font-display text-[2.9rem] font-medium leading-[1.02] tracking-[-0.025em] sm:text-7xl lg:text-[5.75rem]"
            style={{ animationDelay: "90ms" }}
          >
            {t("marketing.hero.titleStart")}
            <br />
            <span className="bg-gradient-to-r from-brand-200 via-leaf-200 to-leaf-300 bg-clip-text pe-2 italic text-transparent rtl:not-italic">
              {t("marketing.hero.titleAccent")}
            </span>
          </h1>

          <p
            className="mk-rise mx-auto mt-8 max-w-2xl text-base leading-relaxed text-white/60 sm:text-xl"
            style={{ animationDelay: "180ms" }}
          >
            {t("marketing.hero.subtitle")}
          </p>

          <div className="mk-rise mt-11 flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-4" style={{ animationDelay: "270ms" }}>
            <TrialButton tone="onDark" />
            <DemoLink tone="onDark" />
          </div>
          {/* "14 days free" only while clinics can start a trial by themselves. */}
          {signupsOpen !== false && (
            <p className="mk-rise mt-4 text-sm text-white/50" style={{ animationDelay: "320ms" }}>
              {t("marketing.cta.trialNote")}
            </p>
          )}
        </div>

        <div className="mk-rise mt-20 [perspective:2200px] sm:mt-24" style={{ animationDelay: "380ms" }}>
          <div
            ref={tiltRef}
            className="transition-transform duration-700 ease-out [transform-style:preserve-3d] [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))]"
          >
            <ProductMockup />
          </div>
        </div>
      </div>
    </section>
  );
}
