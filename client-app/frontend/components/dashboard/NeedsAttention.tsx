"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n";
import { errorText } from "@/lib/api/request";
import { confirmAppointment } from "@/lib/api/appointments";
import { fromDayKey, type CalAppointment } from "@/lib/appointments/calendar";
import { money } from "@/components/dashboard/chart-kit";

/** Patients' own online requests, still waiting for the clinic to confirm them. */
export interface RequestsToConfirm {
  total: number;
  rows: CalAppointment[];
}

/** One unpaid invoice, as GET /billing/outstanding lists it (longest overdue first). */
export interface UnpaidInvoice {
  id: number;
  invoiceNumber: string;
  patientId: number;
  patientName: string;
  remaining: number;
  dueDate: string;
  daysOverdue: number;
}

export interface UnpaidSummary {
  /** How many invoices are unpaid, across the clinic. */
  count: number;
  /** What they still owe, and the part already past its due date (GET /billing/kpis). */
  owed: number | null;
  overdue: number | null;
  rows: UnpaidInvoice[];
}

export interface LowStockItem {
  id: number;
  name: string;
  quantity: number;
  minimum: number;
  out: boolean;
}

const SHOWN = 5;

/**
 * What the desk should act on before it is asked: requests to confirm,
 * invoices still unpaid, stock under its minimum. A part shows only when it
 * has something in it; `undefined` = the role may not see it, `null` = loading.
 */
export function NeedsAttention({
  requests,
  unpaid,
  lowStock,
  canConfirm,
  onConfirmed,
}: {
  requests: RequestsToConfirm | null | undefined;
  unpaid: UnpaidSummary | null | undefined;
  lowStock: LowStockItem[] | null | undefined;
  canConfirm: boolean;
  onConfirmed: () => void;
}) {
  const { t, language } = useTranslation();
  const h = (key: string) => t(`adminDashboard.home.${key}`);
  const locale = language === "ar" ? "ar-LB" : language === "fr" ? "fr-FR" : "en-US";
  const [busy, setBusy] = useState<number | null>(null);

  const loading = requests === null || unpaid === null || lowStock === null;
  const showRequests = !!requests && requests.total > 0;
  const showUnpaid = !!unpaid && unpaid.count > 0;
  const showStock = !!lowStock && lowStock.length > 0;
  const nothing = !loading && !showRequests && !showUnpaid && !showStock;

  const shortDay = (key: string) => fromDayKey(key).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" });

  const confirm = async (a: CalAppointment) => {
    setBusy(a.id);
    try {
      await confirmAppointment(a.id);
      toast.success(h("confirmedToast").replace("{name}", a.patientName));
      onConfirmed();
    } catch (err) {
      toast.error(errorText(err, h("confirmFailed")));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-labelledby="dashboard-attention" className="min-w-0">
      <h2 id="dashboard-attention" className="font-sans text-base font-semibold tracking-normal text-ink-900">
        {h("needsAttention")}
      </h2>

      <div className="mt-3 space-y-6">
        {nothing && <p className="text-sm text-ink-600">{h("nothingNeedsAttention")}</p>}

        {requests && requests.total > 0 && (
          <Part
            title={h("requestsToConfirm")}
            summary={requests.total === 1 ? h("oneRequest") : h("nRequests").replace("{n}", requests.total.toLocaleString())}
            link={{ href: "/admin/appointments/calendar", label: h("openCalendar") }}
          >
            {requests.rows.slice(0, SHOWN).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink-900">{a.patientName}</span>
                  <span className="block truncate text-[13px] tabular-nums text-ink-500">
                    {shortDay(a.date)} · {a.start}
                  </span>
                </span>
                {canConfirm && (
                  <button
                    type="button"
                    onClick={() => confirm(a)}
                    disabled={busy !== null}
                    className="shrink-0 rounded-md border border-ink-200 px-2.5 py-1 text-[13px] font-medium text-ink-800 hover:bg-ink-50 disabled:opacity-50"
                  >
                    {busy === a.id ? h("confirming") : h("confirm")}
                  </button>
                )}
              </li>
            ))}
          </Part>
        )}

        {unpaid && unpaid.count > 0 && (
          <Part
            title={h("unpaidInvoices")}
            summary={[
              unpaid.owed !== null
                ? (unpaid.count === 1 ? h("owedOnOne") : h("owedOnMany").replace("{n}", unpaid.count.toLocaleString())).replace("{amount}", money(unpaid.owed))
                : unpaid.count === 1 ? h("oneUnpaid") : h("nUnpaid").replace("{n}", unpaid.count.toLocaleString()),
              unpaid.overdue ? h("amountOverdue").replace("{amount}", money(unpaid.overdue)) : "",
            ].filter(Boolean).join(" · ")}
            link={{ href: "/admin/money?section=unpaid", label: h("seeAllUnpaid") }}
          >
            {unpaid.rows.slice(0, SHOWN).map((inv) => (
              <li key={inv.id}>
                <Link
                  href={`/admin/billing/patient/${inv.patientId}?bill=${inv.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-ink-50"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-ink-900">{inv.patientName}</span>
                    <span className="block truncate text-[13px] text-ink-500">
                      {inv.invoiceNumber}
                      {" · "}
                      {inv.daysOverdue > 0 ? (
                        <span className="text-brick-700">
                          {inv.daysOverdue === 1 ? h("oneDayOverdue") : h("nDaysOverdue").replace("{n}", inv.daysOverdue.toLocaleString())}
                        </span>
                      ) : inv.dueDate ? (
                        h("dueOn").replace("{date}", shortDay(inv.dueDate))
                      ) : null}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-medium tabular-nums text-ink-900">{money(inv.remaining)}</span>
                </Link>
              </li>
            ))}
          </Part>
        )}

        {lowStock && lowStock.length > 0 && (
          <Part
            title={h("lowStock")}
            summary={lowStock.length === 1 ? h("oneItemLow") : h("nItemsLow").replace("{n}", lowStock.length.toLocaleString())}
            link={{ href: "/admin/inventory", label: h("openInventory") }}
          >
            {lowStock.slice(0, SHOWN).map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink-900" title={item.name}>{item.name}</span>
                  <span className="block truncate text-[13px] tabular-nums text-ink-500">
                    {h("leftOfMinimum").replace("{n}", item.quantity.toLocaleString()).replace("{min}", item.minimum.toLocaleString())}
                  </span>
                </span>
                <span className={item.out ? "shrink-0 text-[13px] text-brick-700" : "shrink-0 text-[13px] text-honey-800"}>
                  {item.out ? h("outOfStock") : h("low")}
                </span>
              </li>
            ))}
          </Part>
        )}

        {loading && (
          <div className="space-y-2" aria-busy="true">
            <span className="block h-4 w-32 rounded bg-ink-100" />
            <span className="block h-16 rounded-lg bg-ink-50" />
          </div>
        )}
      </div>
    </section>
  );
}

/** One kind of thing to act on: a heading with its count, up to five rows, the way to the rest. */
function Part({ title, summary, link, children }: { title: string; summary: string; link: { href: string; label: string }; children: ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-sans text-sm font-semibold tracking-normal text-ink-900">{title}</h3>
        <Link href={link.href} className="shrink-0 text-[13px] font-medium text-brand-700 hover:underline">
          {link.label}
        </Link>
      </div>
      <p className="mt-0.5 text-[13px] text-ink-500">{summary}</p>
      <ul className="mt-2 divide-y divide-ink-100 overflow-hidden rounded-lg border border-ink-200 bg-white">{children}</ul>
    </div>
  );
}
