"use client";

import { useEffect, useRef, useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { PlanCards } from "@/components/plans/PlanCards";
import { featureNames } from "@/components/plans/plan-words";
import { PayContact } from "@/components/plans/PayContact";
import { useTranslation } from "@/lib/i18n";
import { formatDateBeirut } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import {
  fetchPublicPlans,
  fetchSubscription,
  type ClinicSubscription,
  type ClinicUsage,
  type PublicPlan,
  type SubscriptionStatus,
} from "@/lib/api/subscription";
import type { ClinicAccess } from "@/lib/plan";

const STATUS_TONE: Record<SubscriptionStatus, BadgeTone> = {
  free: "leaf",
  trial: "neutral",
  trial_ended: "honey",
  active: "leaf",
  due_soon: "honey",
  overdue: "brick",
  canceled: "neutral",
  none: "neutral",
};

/** The note above everything, for the states that ask the clinic to act. */
const STATUS_NOTE: Partial<Record<SubscriptionStatus, { key: string; className: string }>> = {
  free: { key: "noteFree", className: "border-leaf-200 bg-leaf-50 text-leaf-800" },
  trial: { key: "noteTrial", className: "border-ink-200 bg-ink-50 text-ink-700" },
  trial_ended: { key: "noteTrialEnded", className: "border-honey-200 bg-honey-50 text-honey-800" },
  overdue: { key: "noteOverdue", className: "border-brick-200 bg-brick-50 text-brick-800" },
  due_soon: { key: "noteDueSoon", className: "border-honey-200 bg-honey-50 text-honey-800" },
  none: { key: "noteNone", className: "border-ink-200 bg-ink-50 text-ink-700" },
  canceled: { key: "noteCanceled", className: "border-ink-200 bg-ink-50 text-ink-700" },
};

function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

/**
 * The clinic's Basmaflow subscription, for whoever manages the clinic's
 * settings: the plan, paid-until, the payments Basmaflow recorded, and how to
 * renew. Read-only; payments are recorded on Basmaflow's side.
 */
export default function SubscriptionSettings() {
  const { t } = useTranslation();
  const w = (key: string) => t(`settings.subscription.${key}`);
  const [data, setData] = useState<ClinicSubscription | null>(null);
  const [plans, setPlans] = useState<PublicPlan[]>([]);
  const [error, setError] = useState("");
  // The plan the clinic says it wants: the message to Basmaflow names it.
  const [chosen, setChosen] = useState<PublicPlan | null>(null);
  const payRef = useRef<HTMLElement>(null);
  const choose = (plan: PublicPlan) => {
    setChosen(plan);
    payRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  useEffect(() => {
    fetchSubscription()
      .then(setData)
      .catch((err) => setError(errorText(err, w("loadFailed"))));
    fetchPublicPlans()
      .then(setPlans)
      .catch(() => setPlans([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const interval = (plan: PublicPlan) => {
    if (plan.interval_count === 1) return w(plan.interval === "year" ? "perYear" : "perMonth");
    return w(plan.interval === "year" ? "everyYears" : "everyMonths").replace("{n}", String(plan.interval_count));
  };

  const daysLine = (s: ClinicSubscription): string | null => {
    if (s.days_left === null || !s.paid_until) return null;
    const date = formatDateBeirut(s.paid_until);
    if (s.status === "canceled") return (s.days_left >= 0 ? w("serviceUntil") : w("ended")).replace("{date}", date);
    if (s.status === "trial") {
      if (s.days_left === 0) return w("trialLastDay");
      return s.days_left === 1 ? w("trialOneDay") : w("trialDaysLeft").replace("{n}", String(s.days_left));
    }
    if (s.status === "trial_ended") return w("trialEndedOn").replace("{date}", date);
    if (s.days_left < 0) return w("overdueBy").replace("{n}", String(-s.days_left));
    if (s.days_left === 0) return w("lastDayToday");
    return s.days_left === 1 ? w("oneDayLeft") : w("daysLeft").replace("{n}", String(s.days_left));
  };

  return (
    <SettingsSection title={w("title")} description={w("desc")}>
      {error && <p className="rounded-lg bg-brick-50 px-4 py-3 text-sm text-brick-700">{error}</p>}
      {!data && !error && <LoadingSpinner />}

      {data && (
        <>
          {STATUS_NOTE[data.status] && (
            <p className={`rounded-lg border px-4 py-3 text-sm ${STATUS_NOTE[data.status]!.className}`}>
              {w(STATUS_NOTE[data.status]!.key).replace("{date}", data.paid_until ? formatDateBeirut(data.paid_until) : "")}
            </p>
          )}

          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-3">
            <div>
              <dt className="text-[13px] text-ink-500">{w("plan")}</dt>
              <dd className="mt-1 text-sm text-ink-900">
                {data.plan ? (
                  <>
                    <span className="font-semibold">{data.plan.name}</span>
                    <span className="block tabular-nums text-ink-500">
                      {money(data.plan.price, data.plan.currency)} {interval(data.plan)}
                    </span>
                    {/* No card below shows a plan no longer offered: say here what it includes. */}
                    {!plans.some((p) => p.id === data.plan!.id) && data.plan.features.length > 0 && (
                      <span className="mt-1 block text-ink-500">{featureNames(t, data.plan.features).join(" · ")}</span>
                    )}
                  </>
                ) : (
                  <span className="text-ink-500">{w("noPlan")}</span>
                )}
              </dd>
            </div>
            <div className="sm:border-s sm:border-ink-200 sm:ps-8">
              <dt className="text-[13px] text-ink-500">{w("paidUntil")}</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums text-ink-900">
                {data.status === "free" ? w("notCharged") : data.paid_until ? formatDateBeirut(data.paid_until) : "—"}
              </dd>
            </div>
            <div className="sm:border-s sm:border-ink-200 sm:ps-8">
              <dt className="text-[13px] text-ink-500">{t("common.status")}</dt>
              <dd className="mt-1 flex flex-col items-start gap-1">
                <Badge tone={STATUS_TONE[data.status]}>{t(`settings.subscription.status.${data.status}`)}</Badge>
                {daysLine(data) && <span className="text-xs text-ink-500">{daysLine(data)}</span>}
              </dd>
            </div>
          </dl>

          {data.access && data.usage && <Usage access={data.access} usage={data.usage} />}

          {/* A free clinic has everything and pays nothing: no plans to choose, no instructions. */}
          {data.status !== "free" && plans.length > 0 && (
            <section className="border-t border-ink-200 pt-5">
              <h3 className="text-sm font-semibold text-ink-900">{t("plan.plansTitle")}</h3>
              {data.status === "trial" && <p className="mt-0.5 text-[13px] text-ink-500">{t("plan.trialEverything")}</p>}
              <div className="mt-3">
                <PlanCards plans={plans} currentId={data.plan?.id ?? null} onChoose={choose} />
              </div>
            </section>
          )}

          {data.status !== "free" && (
            <section ref={payRef} className="scroll-mt-6 border-t border-ink-200 pt-5">
              <h3 className="mb-2 text-sm font-semibold text-ink-900">{w("howToPay")}</h3>
              <PayContact howToPay={data.how_to_pay} cardPayments={data.card_payments} plan={chosen} />
            </section>
          )}

          <section className="border-t border-ink-200 pt-5">
            <h3 className="text-sm font-semibold text-ink-900">{w("payments")}</h3>
            <p className="mt-0.5 text-[13px] text-ink-500">{w("paymentsDesc")}</p>
            {data.payments.length === 0 ? (
              <p className="mt-3 text-sm text-ink-500">{w("noPayments")}</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="border-b border-ink-200 text-start text-[13px] text-ink-500">
                      <th className="py-2 pe-3 text-start font-medium">{w("received")}</th>
                      <th className="py-2 pe-3 text-end font-medium">{w("amount")}</th>
                      <th className="py-2 pe-3 text-start font-medium">{w("method")}</th>
                      <th className="py-2 pe-3 text-start font-medium">{w("covers")}</th>
                      <th className="py-2 text-start font-medium">{w("reference")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.payments.map((p) => (
                      <tr key={p.id} className="border-b border-ink-100 last:border-0">
                        <td className="py-2.5 pe-3 tabular-nums text-ink-700">{formatDateBeirut(p.paid_at)}</td>
                        <td className="py-2.5 pe-3 text-end font-medium tabular-nums text-ink-900">{money(p.amount, p.currency)}</td>
                        <td className="py-2.5 pe-3 text-ink-700">{t(`settings.subscription.methods.${p.method}`)}</td>
                        <td className="py-2.5 pe-3 tabular-nums text-ink-700">
                          {formatDateBeirut(p.period_start)} – {formatDateBeirut(p.period_end)}
                        </td>
                        <td className="py-2.5 text-ink-500">{p.reference ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </SettingsSection>
  );
}

/**
 * How much of the plan the clinic uses: patients, staff accounts, branches.
 * A bar where the plan sets a limit, the plain count where it does not.
 */
function Usage({ access, usage }: { access: ClinicAccess; usage: ClinicUsage }) {
  const { t } = useTranslation();
  const rows: { label: string; used: number; limit: number | null }[] = [
    { label: t("plan.usagePatients"), used: usage.patients, limit: access.max_patients },
    { label: t("plan.usageStaff"), used: usage.staff, limit: access.max_staff },
    { label: t("plan.usageBranches"), used: usage.branches, limit: access.max_branches },
  ];
  const n = (value: number) => value.toLocaleString("en-US");
  return (
    <section className="border-t border-ink-200 pt-5">
      <h3 className="text-sm font-semibold text-ink-900">{t("plan.usageTitle")}</h3>
      <dl className="mt-3 space-y-3">
        {rows.map((row) => {
          const share = row.limit ? Math.min(1, row.used / row.limit) : 0;
          const tone = share >= 1 ? "bg-brick-500" : share >= 0.9 ? "bg-honey-500" : "bg-brand-500";
          return (
            <div key={row.label} className="grid grid-cols-[8.5rem_1fr] items-center gap-3 sm:grid-cols-[10rem_1fr_8rem]">
              <dt className="text-sm text-ink-600">{row.label}</dt>
              {row.limit !== null ? (
                <div className="hidden h-2 overflow-hidden rounded-full bg-ink-100 sm:block" aria-hidden>
                  <div className={"h-full rounded-full " + tone} style={{ width: share * 100 + "%" }} />
                </div>
              ) : (
                <span className="hidden sm:block" />
              )}
              <dd className="text-sm tabular-nums text-ink-900 sm:text-end">
                {row.limit !== null
                  ? t("plan.usageOf").replace("{used}", n(row.used)).replace("{limit}", n(row.limit))
                  : t("plan.usageNoLimit").replace("{used}", n(row.used))}
              </dd>
            </div>
          );
        })}
      </dl>
      {usage.staff_held > 0 && usage.staff_frees_at && (
        <p className="mt-3 text-xs text-ink-500">
          {t("plan.usageStaffHeld")
            .replace("{n}", n(usage.staff_held))
            .replace("{date}", formatDateBeirut(usage.staff_frees_at))}
        </p>
      )}
    </section>
  );
}
