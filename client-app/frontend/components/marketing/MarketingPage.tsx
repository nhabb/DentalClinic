"use client";

import { useEffect } from "react";
import { arabicFont } from "./fonts";
import { MarketingNav } from "./MarketingNav";
import { Hero } from "./Hero";
import { FactsStrip } from "./FactsStrip";
import { ProductTour } from "./ProductTour";
import { TeamPhotos } from "./TeamPhotos";
import { VisitFlow } from "./VisitFlow";
import { MadeForRegion } from "./MadeForRegion";
import { Security } from "./Security";
import { Faq } from "./Faq";
import { Pricing, usePublicPlans } from "./Pricing";
import { FinalCta } from "./FinalCta";
import { MarketingFooter } from "./MarketingFooter";

/**
 * Fade blocks marked `data-reveal` in as they scroll into view. Only blocks
 * still below the fold are hidden, and only once this runs, so nothing on
 * the first screen flickers and the page reads in full without JavaScript.
 */
function useScrollReveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.remove("mk-hidden");
          e.target.classList.add("mk-reveal-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    const fold = window.innerHeight;
    document.querySelectorAll<HTMLElement>(".marketing [data-reveal]").forEach((el) => {
      if (el.getBoundingClientRect().top > fold) {
        el.classList.add("mk-hidden");
        io.observe(el);
      }
    });
    return () => io.disconnect();
  }, []);
}

/** basmaflow.com: the product page for clinics. */
export function MarketingPage() {
  useScrollReveal();
  const plans = usePublicPlans();
  return (
    <div className={`marketing min-h-screen bg-white ${arabicFont.variable}`}>
      <MarketingNav showPricing={plans.length > 0} />
      <main>
        <Hero />
        <FactsStrip />
        <ProductTour />
        <TeamPhotos />
        <VisitFlow />
        <MadeForRegion />
        <Security />
        {plans.length > 0 && <Pricing plans={plans} num="06" />}
        <Faq num={plans.length > 0 ? "07" : "06"} />
        <FinalCta />
      </main>
      <MarketingFooter />
    </div>
  );
}
