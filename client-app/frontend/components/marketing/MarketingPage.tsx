"use client";

import { arabicFont } from "./fonts";
import { MarketingNav } from "./MarketingNav";
import { Hero } from "./Hero";
import { VisitStory } from "./VisitStory";
import { FeatureIndex } from "./FeatureIndex";
import { MadeForRegion } from "./MadeForRegion";
import { Security } from "./Security";
import { Faq } from "./Faq";
import { Pricing, usePublicPlans } from "./Pricing";
import { FinalCta } from "./FinalCta";
import { MarketingFooter } from "./MarketingFooter";

/**
 * basmaflow.com: the product page for clinics. A light, still page: what it
 * does, one visit told with times, everything that is in it, the languages,
 * who can see what, the price when a plan is offered, questions, and how to
 * start. Nothing moves by itself.
 */
export function MarketingPage() {
  const plans = usePublicPlans();
  return (
    <div className={`marketing min-h-screen bg-white text-ink-900 ${arabicFont.variable}`}>
      <MarketingNav showPricing={plans.length > 0} />
      <main>
        <Hero />
        <VisitStory />
        <FeatureIndex />
        <MadeForRegion />
        <Security />
        {plans.length > 0 && <Pricing plans={plans} />}
        <Faq />
        <FinalCta />
      </main>
      <MarketingFooter />
    </div>
  );
}
