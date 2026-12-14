import type { PublicPlan } from "@/lib/api/subscription";
import { PLAN_FEATURES } from "@/lib/plan";

type T = (key: string) => string;

/** A price as clinics read it: $29, $59.50. */
export function planMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

/** What the price is for: "per month", "every 3 months", "per year". */
export function periodLabel(t: T, plan: Pick<PublicPlan, "interval" | "interval_count">): string {
  const yearly = plan.interval === "year";
  if (plan.interval_count === 1) return t(yearly ? "settings.subscription.perYear" : "settings.subscription.perMonth");
  return t(yearly ? "settings.subscription.everyYears" : "settings.subscription.everyMonths").replace(
    "{n}",
    String(plan.interval_count),
  );
}

/** True when the plan is billed every single month: the only kind a yearly price is compared with. */
export const isMonthly = (plan: Pick<PublicPlan, "interval" | "interval_count">) =>
  plan.interval === "month" && plan.interval_count === 1;

/** Months a year paid at once saves, against twelve monthly payments; 0 when it saves none. */
export function monthsFree(plan: PublicPlan): number {
  if (plan.yearly_price == null || !isMonthly(plan) || plan.price <= 0) return 0;
  return Math.max(0, Math.round(12 - plan.yearly_price / plan.price));
}

/** "1 branch", "5 branches", "Unlimited branches": one, many or none. */
function count(t: T, n: number | null | undefined, base: string): string {
  if (n == null) return t(`plan.${base}Unlimited`);
  if (n === 1 && base !== "patients") return t(`plan.${base}1`);
  return t(`plan.${base}`).replace("{n}", n.toLocaleString("en-US"));
}

/** The plan's limits, one line each: patients, staff accounts, branches. */
export function limitLines(t: T, plan: Pick<PublicPlan, "max_patients" | "max_staff" | "max_branches">): string[] {
  return [
    count(t, plan.max_patients, "patients"),
    count(t, plan.max_staff, "staff"),
    count(t, plan.max_branches, "branches"),
  ];
}

/** The features the plan includes, in the catalog's order, as their names. */
export function featureNames(t: T, features: readonly string[] | undefined): string[] {
  return PLAN_FEATURES.filter((f) => (features ?? []).includes(f.key)).map((f) => t(`plan.features.${f.key}`));
}

/**
 * What the plan adds to the one before it, for "Everything in X, plus:", or
 * null when it does not hold everything the one before it has (the card then
 * lists all it includes, so it never promises what it does not give).
 */
export function addedFeatures(plan: PublicPlan, previous: PublicPlan | undefined): string[] | null {
  const mine = plan.features ?? [];
  const theirs = previous?.features ?? [];
  if (!previous || !theirs.every((f) => mine.includes(f))) return null;
  return mine.filter((f) => !theirs.includes(f));
}
