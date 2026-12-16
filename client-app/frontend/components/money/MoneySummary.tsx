"use client";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { money, type Plan } from "@/components/billing/quote-doc";
import { formatDateBeirut } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { MONEY_KEY } from "@/components/billing/money-words";
import { daysOverdue, isLive, type Invoice } from "@/components/billing/invoice-doc";
import type { MoneyFigures, PlanFigures } from "./useMoneyFile";

/*
 * Where this patient stands, in one sentence and four figures.
 *
 * The sentence is what a person reads first: "Billed $1,750.00, paid
 * $1,150.00, owes $600.00 on 1 bill · $200.00 prepaid". Under it, the three
 * figures the owner asked for and nothing else: Quote total (what the whole
 * plan comes to at the quote's prices, and whether the patient agreed), Total paid (every dollar
 * received, split into what is on bills and what is prepaid), Billed (with
 * how much of it is paid, as a bar, and what is still unpaid) and Not yet
 * billed (what of the plan has no bill). Every figure is the server's; this
 * only says them.
 */

function Figure({
  label,
  value,
  accent,
  detail,
  badges,
}: {
  label: string;
  value: string;
  accent: "ink" | "leaf" | "brand" | "clay";
  /** One plain line under the figure saying what it is made of. */
  detail?: React.ReactNode;
  badges?: React.ReactNode;
}) {
  // The accent is kept in the signature for callers; the figures are plain ink now.
  void accent;
  return (
    <div className="min-w-0 bg-card px-3 py-2.5 sm:px-4 sm:py-3">
      <div className="text-[13px] text-ink-500">{label}</div>
      <div className="mt-0.5 text-lg font-semibold tabular-nums text-ink-900 sm:text-xl">{value}</div>
      {detail && <div className="mt-0.5 text-xs text-ink-600">{detail}</div>}
      {badges && <div className="mt-1.5 flex flex-wrap gap-1">{badges}</div>}
    </div>
  );
}

/** How much of what was invoiced has been paid, as a bar the eye reads at once. */
function PaidBar({ paid, billed }: { paid: number; billed: number }) {
  const { t } = useTranslation();
  if (billed <= 0) return null;
  const pct = Math.max(0, Math.min(100, Math.round((paid / billed) * 100)));
  return (
    <div
      className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-ink-200/70"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={t("monSummary.paidBarAria").replace("{pct}", String(pct))}
    >
      <div
        className={cn("h-full rounded-full", pct >= 100 ? "bg-leaf-500" : "bg-leaf-400")}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** The one-sentence summary, from the same figures as the cards. */
export function summarySentence(
  figures: MoneyFigures,
  planFigures: PlanFigures | null,
  invoices: Invoice[],
  t: (key: string) => string,
): string {
  const owed = invoices.filter((i) => isLive(i) && i.remaining_amount > 0);
  const late = owed.filter((i) => daysOverdue(i) > 0);
  const parts: string[] = [];
  if (figures.due_now > 0) {
    // Billed, paid, owed: the three numbers a person wants, in that order,
    // so "owes" is never read without the two it comes from.
    parts.push(
      t(owed.length === 1 ? "monSummary.owesOne" : "monSummary.owes")
        .replace("{billed}", `$${money(figures.billed)}`)
        .replace("{paid}", `$${money(figures.applied)}`)
        .replace("{owed}", `$${money(figures.due_now)}`)
        .replace("{n}", String(owed.length)) +
        (late.length > 0
          ? t(late.length === 1 ? "monSummary.lateOne" : "monSummary.late")
              .replace("{n}", String(late.length))
              .replace("{days}", String(Math.max(...late.map(daysOverdue))))
          : ""),
    );
  } else if (figures.billed > 0) {
    parts.push(t("monSummary.paidInFull").replace("{billed}", `$${money(figures.billed)}`));
  } else {
    parts.push(t("monSummary.nothingInvoiced"));
  }
  if (figures.credit_held > 0) parts.push(t("monCommon.amountPrepaid").replace("{amount}", `$${money(figures.credit_held)}`));
  if (planFigures && planFigures.unbilled_value > 0) {
    parts.push(t("monSummary.unbilled").replace("{amount}", `$${money(planFigures.unbilled_value)}`));
  }
  return parts.join(" · ") + ".";
}

export function MoneySummary({
  figures,
  planFigures,
  plan,
  invoices,
}: {
  figures: MoneyFigures;
  planFigures: PlanFigures | null;
  /** The plan itself, for how many lines it has and whether the patient agreed. */
  plan: Plan | null;
  invoices: Invoice[];
}) {
  const { t } = useTranslation();
  const prepaid = figures.credit_held;
  const billCount = invoices.filter(isLive).length;
  const unbilled = planFigures?.unbilled_value ?? 0;
  const planValue = planFigures?.plan_value ?? 0;

  const paidDetail =
    figures.received <= 0
      ? t("monSummary.nothingReceived")
      : prepaid > 0
        ? t("monSummary.appliedAndPrepaid")
            .replace("{applied}", `$${money(figures.applied)}`)
            .replace("{prepaid}", `$${money(prepaid)}`)
        : t("monSummary.allApplied");

  return (
    <section className="space-y-3">
      <p className="text-sm font-semibold text-ink-900 sm:text-base">
        {summarySentence(figures, planFigures, invoices, t)}
      </p>
      {/* A plain strip: hairlines between the figures, two by two on a phone. */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-ink-200 bg-ink-200 sm:grid-cols-4">
        <Figure
          label={t(MONEY_KEY.quoteTotal)}
          value={`$${money(planValue)}`}
          accent="ink"
          detail={
            plan && plan.lines.length > 0
              ? `${t(plan.lines.length === 1 ? "monSummary.lineCountOne" : "monSummary.lineCount").replace(
                  "{n}",
                  String(plan.lines.length),
                )} · ${
                  plan.accepted_at
                    ? t(plan.agreement_stale ? "monSummary.agreedChanged" : "monSummary.agreed").replace(
                        "{date}",
                        formatDateBeirut(plan.accepted_at),
                      )
                    : t("monSummary.notAgreed")
                }`
              : t("monSummary.nothingPlanned")
          }
          badges={
            planFigures && planFigures.unpriced_lines > 0 ? (
              <Badge tone="honey">{t("monCommon.notPricedCount").replace("{n}", String(planFigures.unpriced_lines))}</Badge>
            ) : null
          }
        />
        <Figure
          label={t(MONEY_KEY.received)}
          value={`$${money(figures.received)}`}
          accent="leaf"
          detail={paidDetail}
          badges={
            prepaid > 0 && figures.due_now > 0 ? (
              <Badge tone="honey">
                {t("monSummary.prepaidWhileUnpaid").replace("{amount}", `$${money(figures.due_now)}`)}
              </Badge>
            ) : null
          }
        />
        <Figure
          label={t(MONEY_KEY.billed)}
          value={`$${money(figures.billed)}`}
          accent="brand"
          detail={
            figures.billed > 0 ? (
              <>
                {t(billCount === 1 ? "monSummary.onInvoicesPaidOne" : "monSummary.onInvoicesPaid")
                  .replace("{n}", String(billCount))
                  .replace("{amount}", `$${money(figures.applied)}`)}
                <PaidBar paid={figures.applied} billed={figures.billed} />
              </>
            ) : (
              t("monSummary.noInvoice")
            )
          }
          badges={
            figures.billed > 0 ? (
              figures.due_now > 0 ? (
                <Badge tone="brick">
                  {t("monSummary.amountUnpaid").replace("{amount}", `$${money(figures.due_now)}`)}
                </Badge>
              ) : (
                <Badge tone="leaf">{t("monSummary.nothingUnpaid")}</Badge>
              )
            ) : null
          }
        />
        <Figure
          label={t(MONEY_KEY.notYetBilled)}
          value={`$${money(unbilled)}`}
          accent="clay"
          detail={
            planValue > 0
              ? unbilled > 0
                ? t("monSummary.ofQuote").replace("{amount}", `$${money(planValue)}`)
                : t("monSummary.wholeQuoteInvoiced").replace("{amount}", `$${money(planValue)}`)
              : t("monSummary.nothingPlanned")
          }
        />
      </div>
    </section>
  );
}
