"use client";

import { Check } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import type { PublicPlan } from "@/lib/api/subscription";
import { featureNames, isMonthly, limitLines, planMoney, periodLabel } from "./plan-words";
import { cn } from "@/lib/utils";

/**
 * The plans side by side inside the app (Settings, Subscription and the
 * paused page): price, limits, and what each includes. `currentId` marks the
 * clinic's own plan; `onChoose` adds a button to every other one.
 */
export function PlanCards({
  plans,
  currentId,
  onChoose,
}: {
  plans: PublicPlan[];
  currentId?: string | null;
  onChoose?: (plan: PublicPlan) => void;
}) {
  const { t } = useTranslation();
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {plans.map((plan) => {
        const current = currentId !== undefined && currentId !== null && String(plan.id) === String(currentId);
        return (
          <li
            key={plan.id}
            className={cn("flex flex-col rounded-lg border p-4", current ? "border-brand-300 bg-brand-50/40" : "border-ink-200")}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink-900">{plan.name}</p>
              {current && <span className="text-xs font-medium text-brand-700">{t("plan.current")}</span>}
            </div>
            <p className="mt-1 text-base font-semibold tabular-nums text-ink-950">
              {planMoney(plan.price, plan.currency)}{" "}
              <span className="text-sm font-normal text-ink-500">{periodLabel(t, plan)}</span>
            </p>
            {plan.yearly_price != null && isMonthly(plan) && (
              <p className="text-xs text-ink-500">
                {t("plan.yearly").replace("{price}", planMoney(plan.yearly_price, plan.currency))}
              </p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-ink-600">{limitLines(t, plan).join(" · ")}</p>
            <ul className="mt-3 flex-1 space-y-1.5 border-t border-ink-100 pt-3 text-[13px] text-ink-700">
              {[t("plan.core"), ...featureNames(t, plan.features)].map((line) => (
                <li key={line} className="flex gap-2">
                  <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-brand-600" />
                  {line}
                </li>
              ))}
            </ul>
            {onChoose && !current && (
              <button
                type="button"
                onClick={() => onChoose(plan)}
                className="mt-4 inline-flex h-9 items-center justify-center rounded-lg border border-ink-200 px-3 text-sm font-semibold text-ink-800 transition-colors hover:bg-ink-50"
              >
                {t("plan.choose").replace("{plan}", plan.name)}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
