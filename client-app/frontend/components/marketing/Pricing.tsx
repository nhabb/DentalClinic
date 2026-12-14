"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { fetchPublicPlans, type PublicPlan } from "@/lib/api/subscription";
import {
  addedFeatures,
  featureNames,
  isMonthly,
  limitLines,
  monthsFree,
  planMoney,
  periodLabel,
} from "@/components/plans/plan-words";
import { TrialButton } from "./CtaButtons";
import { useSignupsOpen } from "@/lib/useSignupsOpen";
import { SectionHeading } from "./SectionHeading";
import { SECTIONS } from "./site";

/**
 * The plans Basmaflow offers, as set in the platform console. Empty until the
 * first plan is offered there: the page then shows no pricing at all rather
 * than an empty section.
 */
export function usePublicPlans(): PublicPlan[] {
  const [plans, setPlans] = useState<PublicPlan[]>([]);
  useEffect(() => {
    fetchPublicPlans()
      .then(setPlans)
      .catch(() => setPlans([]));
  }, []);
  return plans;
}

/**
 * Each plan's price (monthly, or yearly where the plan offers it), its limits
 * and what it includes: the first plan lists the core and its features, each
 * next one only what it adds ("Everything in Essential, plus:").
 */
export function Pricing({ plans, num }: { plans: PublicPlan[]; num: string }) {
  const { t } = useTranslation();
  const signupsOpen = useSignupsOpen();
  const [yearly, setYearly] = useState(false);
  const offersYearly = plans.some((p) => p.yearly_price != null && isMonthly(p));
  // "N months free" only when every plan offered yearly saves the same number of months.
  const savings = new Set(plans.filter((p) => p.yearly_price != null && isMonthly(p)).map(monthsFree));
  const saved = savings.size === 1 ? [...savings][0] : 0;
  // The middle card of three is the one to look at first.
  const featured = plans.length === 3 ? 1 : -1;

  return (
    <section id={SECTIONS.pricing} className="scroll-mt-20 py-28 sm:py-40">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          num={num}
          eyebrow={t("marketing.pricing.eyebrow")}
          title={t("marketing.pricing.title")}
          subtitle={t(signupsOpen === false ? "marketing.pricing.subtitleClosed" : "marketing.pricing.subtitle")}
        />

        {offersYearly && (
          <div data-reveal className="mt-10 flex justify-center">
            <div role="radiogroup" className="inline-flex rounded-full bg-ink-100 p-1 text-sm font-medium">
              {[false, true].map((y) => (
                <button
                  key={String(y)}
                  type="button"
                  role="radio"
                  aria-checked={yearly === y}
                  onClick={() => setYearly(y)}
                  className={`rounded-full px-5 py-2 transition-colors ${yearly === y ? "bg-white text-ink-950 shadow-sm" : "text-ink-500 hover:text-ink-800"}`}
                >
                  {t(y ? "marketing.pricing.yearly" : "marketing.pricing.monthly")}
                  {y && saved > 0 && (
                    <span className="ms-2 text-xs text-leaf-700">{t("marketing.pricing.yearlySave").replace("{n}", String(saved))}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        <div
          data-reveal
          className={`mx-auto mt-12 grid gap-6 ${plans.length === 1 ? "max-w-md" : plans.length === 2 ? "max-w-3xl sm:grid-cols-2" : "lg:grid-cols-3"}`}
        >
          {plans.map((plan, i) => {
            const dark = i === featured;
            const showYearly = yearly && plan.yearly_price != null && isMonthly(plan);
            // A year paid at once, shown as what it costs a month.
            const shown = showYearly ? plan.yearly_price! / 12 : plan.price;
            const previous = i > 0 ? plans[i - 1] : undefined;
            const added = addedFeatures(plan, previous);
            const lines = added ? featureNames(t, added) : [t("plan.core"), ...featureNames(t, plan.features)];
            return (
              <article
                key={plan.id}
                className={`flex flex-col rounded-3xl p-8 ring-1 transition-shadow duration-300 ${
                  dark ? "bg-ink-950 text-white ring-ink-950 shadow-[0_30px_60px_-30px_rgb(19_24_35/0.6)]" : "bg-white ring-ink-200 hover:shadow-[0_24px_48px_-28px_rgb(19_24_35/0.35)]"
                }`}
              >
                <h3 className={`text-sm font-semibold uppercase tracking-[0.18em] ${dark ? "text-leaf-300" : "text-brand-600"}`}>{plan.name}</h3>
                <p className="mt-6 flex items-baseline gap-2">
                  <span className={`font-display text-5xl font-medium tracking-tight ${dark ? "text-white" : "text-ink-950"}`}>
                    {planMoney(Math.round(shown * 100) / 100, plan.currency)}
                  </span>
                  <span className={`text-sm ${dark ? "text-white/60" : "text-ink-500"}`}>
                    {isMonthly(plan) ? t("marketing.pricing.perMonth") : periodLabel(t, plan)}
                  </span>
                </p>
                <p className={`mt-1 h-5 text-sm ${dark ? "text-white/60" : "text-ink-500"}`}>
                  {showYearly && t("marketing.pricing.billedYearly").replace("{price}", planMoney(plan.yearly_price!, plan.currency))}
                </p>
                {plan.description && <p className={`mt-4 text-[15px] leading-relaxed ${dark ? "text-white/70" : "text-ink-500"}`}>{plan.description}</p>}
                <p className={`mt-6 text-sm ${dark ? "text-white/80" : "text-ink-700"}`}>{limitLines(t, plan).join(" · ")}</p>
                <ul className={`mt-6 flex-1 space-y-3 border-t pt-6 text-[15px] ${dark ? "border-white/10 text-white/85" : "border-ink-100 text-ink-700"}`}>
                  {added && previous && (
                    <li className={`text-sm ${dark ? "text-white/60" : "text-ink-500"}`}>
                      {t("marketing.pricing.everythingIn").replace("{plan}", previous.name)}
                    </li>
                  )}
                  {lines.map((line) => (
                    <li key={line} className="flex gap-3">
                      <Check className={`mt-0.5 h-4 w-4 shrink-0 ${dark ? "text-leaf-300" : "text-brand-600"}`} aria-hidden />
                      {line}
                    </li>
                  ))}
                </ul>
                <TrialButton tone={dark ? "onDark" : "onLight"} size="sm" className="mt-10 w-full" />
              </article>
            );
          })}
        </div>
        <p data-reveal className="mx-auto mt-10 max-w-2xl text-center text-sm text-ink-400">
          {t("marketing.pricing.footnote")}
        </p>
      </div>
    </section>
  );
}
