"use client";

import { useEffect, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { CONTACT, whatsappHref } from "@/components/marketing/site";
import { EmailMenu } from "@/components/ui/EmailMenu";
import { useTranslation } from "@/lib/i18n";
import { formatDateBeirut } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import {
  fetchPublicPlans,
  fetchSubscription,
  type ClinicSubscription,
  type PublicPlan,
  type SubscriptionStatus,
} from "@/lib/api/subscription";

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

/** States where the plans on offer are shown, to choose one. */
const SHOW_PLANS: SubscriptionStatus[] = ["trial", "trial_ended", "none", "canceled"];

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

  const renewSubject = "Basmaflow subscription";
  const whatsapp = whatsappHref(renewSubject);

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

          {SHOW_PLANS.includes(data.status) && plans.length > 0 && (
            <section className="border-t border-ink-200 pt-5">
              <h3 className="text-sm font-semibold text-ink-900">{w("plansTitle")}</h3>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {plans.map((plan) => (
                  <li key={plan.id} className="rounded-lg border border-ink-200 p-4">
                    <p className="text-sm font-semibold text-ink-900">{plan.name}</p>
                    <p className="mt-1 text-base font-semibold tabular-nums text-ink-950">
                      {money(plan.price, plan.currency)} <span className="text-sm font-normal text-ink-500">{interval(plan)}</span>
                    </p>
                    {plan.description && <p className="mt-1 text-xs text-ink-500">{plan.description}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* A free clinic has nothing to pay, so no instructions for paying. */}
          {data.status !== "free" && (
            <section className="border-t border-ink-200 pt-5">
              <h3 className="text-sm font-semibold text-ink-900">{w("howToPay")}</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-600">{data.how_to_pay ?? w("howToPayDefault")}</p>
              {!data.card_payments && <p className="mt-2 text-xs text-ink-500">{w("cardSoon")}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <EmailMenu
                  to={CONTACT.supportEmail}
                  subject={renewSubject}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
                >
                  {w("contact")}
                </EmailMenu>
                {whatsapp && (
                  <a
                    href={whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-ink-200 px-4 text-sm font-semibold text-ink-700 transition-colors hover:bg-ink-50"
                  >
                    <FaWhatsapp className="size-4 text-ink-500" /> WhatsApp
                  </a>
                )}
              </div>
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
