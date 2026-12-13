"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { fetchPublicPlans, type PublicPlan } from "@/lib/api/subscription";
import { TrialButton } from "./CtaButtons";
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

/** The plans side by side, then what every plan includes, said once rather than on every card. */
export function Pricing({ plans }: { plans: PublicPlan[] }) {
  const { t } = useTranslation();
  const period = (plan: PublicPlan) =>
    plan.interval_count === 1
      ? t(plan.interval === "year" ? "marketing.pricing.perYear" : "marketing.pricing.perMonth")
      : t(plan.interval === "year" ? "marketing.pricing.everyYears" : "marketing.pricing.everyMonths").replace(
          "{n}",
          String(plan.interval_count),
        );

  return (
    <section id={SECTIONS.pricing} aria-labelledby="pricing-title" className="border-t border-ink-200 bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="pricing-title" title={t("marketing.pricing.title")} intro={t("marketing.pricing.subtitle")} />

        <div className={`mt-12 grid gap-5 ${plans.length === 1 ? "max-w-sm" : plans.length === 2 ? "max-w-3xl sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
          {plans.map((plan) => (
            <article key={plan.id} className="flex flex-col rounded-xl border border-ink-200 p-6 sm:p-7">
              <h3 className="text-base font-semibold text-ink-950">{plan.name}</h3>
              <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
                <span className="text-4xl font-semibold tracking-tight text-ink-950" dir="ltr">
                  {price(plan)}
                </span>
                <span className="text-sm text-ink-500">{period(plan)}</span>
              </p>
              {plan.description && <p className="mt-3 text-[15px] leading-relaxed text-ink-600">{plan.description}</p>}
              <div className="mt-auto pt-7">
                <TrialButton size="sm" className="w-full" />
              </div>
            </article>
          ))}
        </div>

        <div className="mt-10 grid gap-8 border-t border-ink-200 pt-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <ul className="space-y-2.5 text-[15px] text-ink-700">
            {INCLUDED.map((n) => (
              <li key={n} className="flex gap-3">
                <Check className="mt-1 h-4 w-4 shrink-0 text-leaf-600" aria-hidden />
                {t(`marketing.pricing.included${n}`)}
              </li>
            ))}
          </ul>
          <p className="text-[15px] leading-relaxed text-ink-600">{t("marketing.pricing.footnote")}</p>
        </div>
      </div>
    </section>
  );
}
