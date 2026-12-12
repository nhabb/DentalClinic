"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { fetchPublicPlans, type PublicPlan } from "@/lib/api/subscription";
import { DemoButton } from "./CtaButtons";
import { SectionHeading } from "./SectionHeading";
import { SECTIONS } from "./site";

/** Every plan includes the whole product: plans differ by period and price only. */
const INCLUDED = ["1", "2", "3", "4", "5"];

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

function price(plan: PublicPlan): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: plan.currency,
      maximumFractionDigits: Number.isInteger(plan.price) ? 0 : 2,
    }).format(plan.price);
  } catch {
    return `${plan.price} ${plan.currency}`;
  }
}

export function Pricing({ plans, num }: { plans: PublicPlan[]; num: string }) {
  const { t } = useTranslation();
  const period = (plan: PublicPlan) =>
    plan.interval_count === 1
      ? t(plan.interval === "year" ? "marketing.pricing.perYear" : "marketing.pricing.perMonth")
      : t(plan.interval === "year" ? "marketing.pricing.everyYears" : "marketing.pricing.everyMonths").replace(
          "{n}",
          String(plan.interval_count),
        );
  // The middle card of three is the one to look at first.
  const featured = plans.length === 3 ? 1 : -1;

  return (
    <section id={SECTIONS.pricing} className="scroll-mt-20 py-28 sm:py-40">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          num={num}
          eyebrow={t("marketing.pricing.eyebrow")}
          title={t("marketing.pricing.title")}
          subtitle={t("marketing.pricing.subtitle")}
        />
        <div
          data-reveal
          className={`mx-auto mt-16 grid gap-6 ${plans.length === 1 ? "max-w-md" : plans.length === 2 ? "max-w-3xl sm:grid-cols-2" : "lg:grid-cols-3"}`}
        >
          {plans.map((plan, i) => {
            const dark = i === featured;
            return (
              <article
                key={plan.id}
                className={`flex flex-col rounded-3xl p-8 ring-1 transition-shadow duration-300 ${
                  dark ? "bg-ink-950 text-white ring-ink-950 shadow-[0_30px_60px_-30px_rgb(19_24_35/0.6)]" : "bg-white ring-ink-200 hover:shadow-[0_24px_48px_-28px_rgb(19_24_35/0.35)]"
                }`}
              >
                <h3 className={`text-sm font-semibold uppercase tracking-[0.18em] ${dark ? "text-leaf-300" : "text-brand-600"}`}>{plan.name}</h3>
                <p className="mt-6 flex items-baseline gap-2">
                  <span className={`font-display text-5xl font-medium tracking-tight ${dark ? "text-white" : "text-ink-950"}`}>{price(plan)}</span>
                  <span className={`text-sm ${dark ? "text-white/60" : "text-ink-500"}`}>{period(plan)}</span>
                </p>
                {plan.description && <p className={`mt-4 text-[15px] leading-relaxed ${dark ? "text-white/70" : "text-ink-500"}`}>{plan.description}</p>}
                <ul className={`mt-8 flex-1 space-y-3 border-t pt-8 text-[15px] ${dark ? "border-white/10 text-white/85" : "border-ink-100 text-ink-700"}`}>
                  {INCLUDED.map((n) => (
                    <li key={n} className="flex gap-3">
                      <Check className={`mt-0.5 h-4 w-4 shrink-0 ${dark ? "text-leaf-300" : "text-brand-600"}`} aria-hidden />
                      {t(`marketing.pricing.included${n}`)}
                    </li>
                  ))}
                </ul>
                <DemoButton tone={dark ? "onDark" : "onLight"} size="sm" label={t("marketing.pricing.cta")} className="mt-10 w-full" />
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
