"use client";

// Billing analytics sub-page.
//
// Backend contract (NestJS, see backend/src/doctor/billing):
//   GET /api/billing/kpis            → { all_time: {...}, this_month, last_month, growth }
//   GET /api/billing/invoices        → { data: TreatmentInvoice[] }
//   GET /api/billing/invoice-payments → InvoicePayment[]
//
// NOTE FOR BACKEND TEAM: billing.service.ts already has getAgingReport() and
// getPaymentsAnalytics(months) fully implemented, but neither is wired to a
// controller route. This page replicates the same aging-bucket logic
// (0-30/31-60/61-90/90+ days on open+partial invoices) client-side from the
// /billing/invoices list in the meantime — exposing GET /billing/aging and
// GET /billing/payments-analytics would let this page fetch pre-aggregated
// data instead.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { FaFileInvoiceDollar, FaWallet, FaChartPie, FaPercentage } from "react-icons/fa";
import { apiFetch } from "@/lib/api/client";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import {
  Card,
  Kpi,
  Donut,
  HBars,
  ChartTooltip,
  money,
  SERIES,
  INK,
  INVOICE_STATUS_COLOR,
} from "@/components/dashboard/chart-kit";
import { useTranslation } from "@/lib/i18n";

interface Kpis {
  all_time: {
    total_billed: number;
    total_collected: number;
    total_outstanding: number;
    total_expenses: number;
    net_profit: number;
    collection_rate_pct: number;
    average_invoice: number;
    total_invoices: number;
  };
}

interface Invoice {
  id: number;
  total_amount: number;
  remaining_amount: number;
  status: "open" | "partial" | "paid" | "cancelled";
  /** Payment terms: balances age from this day. */
  due_date: string;
  created_at: string;
}

interface InvoicePayment {
  id: number;
  amount: number;
  payment_method: string | null;
  created_at: string;
}

/** The API's aging buckets (GET /billing/aging): balances owed, by days past their due date. */
const AGING_BUCKETS = [
  { key: "not_yet_due", labelKey: "rptInvoices.notYetDue" },
  { key: "0_30_days", labelKey: "rptInvoices.overdue1to30" },
  { key: "31_60_days", labelKey: "rptInvoices.overdue31to60" },
  { key: "61_90_days", labelKey: "rptInvoices.overdue61to90" },
  { key: "90_plus_days", labelKey: "rptInvoices.overdue90plus" },
] as const;

/** The status words of the billing page. */
const INVOICE_STATUS_WORD: Record<Exclude<Invoice["status"], "cancelled">, string> = {
  open: "billing.statusOpen",
  partial: "billing.statusPartial",
  paid: "billing.statusPaid",
};

const monthKeyOf = (iso: string) => iso.slice(0, 7);
const monthLabel = (locale: string, ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString(locale, { month: "short", year: "2-digit" });
};
/** A method the app has no word for is spelled from its code. */
const methodLabel = (m: string) => m.charAt(0).toUpperCase() + m.slice(1).replace(/_/g, " ");

export default function InvoicesReport() {
  const { t, language } = useTranslation();
  const locale = language === "ar" ? "ar-LB" : language === "fr" ? "fr-FR" : "en-US";
  const methodName = (m: string) => {
    const key = `patientPortal.billing.methods.${m}`;
    const word = t(key);
    return word !== key ? word : methodLabel(m);
  };
  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<InvoicePayment[]>([]);
  // Aging comes from the API: the same buckets the assistant and the reports use.
  const [agingBuckets, setAgingBuckets] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      apiFetch("/api/billing/kpis").then((r) => (r.ok ? r.json() : null)),
      apiFetch("/api/billing/invoices?limit=500").then((r) => (r.ok ? r.json() : { data: [] })),
      apiFetch("/api/billing/invoice-payments?limit=1000").then((r) => (r.ok ? r.json() : [])),
      apiFetch("/api/billing/aging").then((r) => (r.ok ? r.json() : { buckets: {} })),
    ])
      .then(([kpisJson, invoicesJson, paymentsJson, agingJson]) => {
        if (cancelled) return;
        setKpis(kpisJson);
        setAgingBuckets(agingJson?.buckets ?? {});
        setInvoices(
          (Array.isArray(invoicesJson?.data) ? invoicesJson.data : []).map((inv: any) => ({
            id: Number(inv.id),
            total_amount: Number(inv.total_amount),
            remaining_amount: Number(inv.remaining_amount),
            status: inv.status,
            due_date: inv.due_date ?? inv.procedure_date ?? inv.created_at,
            created_at: inv.created_at,
          })),
        );
        setPayments(
          (Array.isArray(paymentsJson) ? paymentsJson : []).map((p: any) => ({
            id: Number(p.id),
            amount: Number(p.amount),
            payment_method: p.payment_method,
            created_at: p.created_at,
          })),
        );
      })
      .catch(() => {
        if (!cancelled) toast.error(t("rptInvoices.loadFailed"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Invoices by status — totals in dollars. A cancelled invoice was never really billed.
  const statusTotals: Record<string, number> = { open: 0, partial: 0, paid: 0 };
  invoices
    .filter((inv) => inv.status !== "cancelled")
    .forEach((inv) => {
      statusTotals[inv.status] = (statusTotals[inv.status] ?? 0) + inv.total_amount;
    });
  const statusSlices = (Object.keys(statusTotals) as Exclude<Invoice["status"], "cancelled">[])
    .filter((s) => statusTotals[s] > 0)
    .map((s) => ({
      key: s,
      label: t(INVOICE_STATUS_WORD[s]),
      value: statusTotals[s],
      color: INVOICE_STATUS_COLOR[s],
    }));

  // Aging — balances still owed, by days past their due date, as the API reports them.
  const agingRows = AGING_BUCKETS.map((b, i) => ({
    key: b.key,
    label: t(b.labelKey),
    value: Number(agingBuckets[b.key] ?? 0),
    color: SERIES[i % SERIES.length],
  }));

  // Payments by method.
  const methodTotals: Record<string, number> = {};
  payments.forEach((p) => {
    const m = p.payment_method || "other";
    methodTotals[m] = (methodTotals[m] ?? 0) + p.amount;
  });
  const methodSlices = Object.entries(methodTotals).map(([m, total], i) => ({
    key: m,
    label: methodName(m),
    value: total,
    color: SERIES[i % SERIES.length],
  }));

  // Income (payments received) by month.
  const monthlyIncome: Record<string, number> = {};
  payments.forEach((p) => {
    const key = monthKeyOf(p.created_at);
    monthlyIncome[key] = (monthlyIncome[key] ?? 0) + p.amount;
  });
  const incomeChart = Object.entries(monthlyIncome)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([ym, amount]) => ({ label: monthLabel(locale, ym), amount }));

  const kpiAll = kpis?.all_time;

  return (
    <div>
      {loading && !kpis ? (
        <LoadingSpinner label={t("rptInvoices.loading")} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Kpi
              label={t("rptInvoices.totalInvoiced")}
              value={money(kpiAll?.total_billed ?? 0)}
              sub={t("rptInvoices.nInvoices").replace("{n}", String(kpiAll?.total_invoices ?? 0))}
            />
            <Kpi label={t("payments.collected")} value={money(kpiAll?.total_collected ?? 0)} tone="good" />
            <Kpi
              icon={<FaChartPie />}
              label={t("adminDashboard.outstanding")}
              value={money(kpiAll?.total_outstanding ?? 0)}
              tone={kpiAll && kpiAll.total_outstanding > 0 ? "warn" : "neutral"}
            />
            <Kpi label={t("rptInvoices.collectionRate")} value={`${kpiAll?.collection_rate_pct ?? 0}%`} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
            <Card title={t("rptInvoices.paymentsReceived")} subtitle={t("adminDashboard.last12Months")} className="lg:col-span-2">
              {incomeChart.every((m) => m.amount === 0) ? (
                <p className="flex h-64 items-center justify-center text-sm text-gray-400">
                  {t("rptInvoices.noPaymentsInPeriod")}
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer initialDimension={{ width: 1, height: 1 }} width="100%" height="100%">
                    <BarChart data={incomeChart} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={INK.grid} vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: INK.muted }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis tick={{ fontSize: 11, fill: INK.muted }} axisLine={false} tickLine={false} width={48} />
                      <Tooltip content={<ChartTooltip formatter={money} />} />
                      <Bar
                        dataKey="amount"
                        name={t("payments.collected")}
                        fill={SERIES[0]}
                        radius={[6, 6, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card title={t("adminDashboard.invoicesByStatus")}>
              <Donut
                slices={statusSlices}
                selected={selectedStatus}
                onSelect={(key) => setSelectedStatus((prev) => (prev === key ? null : key))}
                formatter={money}
                emptyLabel={t("billing.noInvoices")}
                hint={t("adminDashboard.invoiced")}
              />
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card title={t("rptInvoices.outstandingByAge")} subtitle={t("rptInvoices.outstandingHint")}>
              <HBars
                rows={agingRows}
                selected={null}
                onSelect={() => {}}
                emptyLabel={t("rptInvoices.nothingOutstanding")}
                formatter={money}
              />
            </Card>

            <Card title={t("adminDashboard.paymentsByMethod")}>
              <Donut
                slices={methodSlices}
                selected={selectedMethod}
                onSelect={(key) => setSelectedMethod((prev) => (prev === key ? null : key))}
                formatter={money}
                emptyLabel={t("rptInvoices.noPaymentsYet")}
                hint={t("adminDashboard.collected")}
              />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
