"use client";

// Expenses analytics sub-page.
//
// Backend contract (NestJS, see backend/src/doctor/expenses):
//   GET /api/expenses/analytics?months=N → { period_months, total, total_paid,
//     total_outstanding, monthly: [{month:"YYYY-MM", amount}], by_category: [{category, total, count}] }
// The backend already aggregates monthly trend + category breakdown, so this
// page charts the response directly rather than re-deriving it client-side.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { FaMoneyBillWave, FaCheckCircle, FaWallet, FaLayerGroup } from "react-icons/fa";
import { apiFetch } from "@/lib/api/client";
import { useTranslation } from "@/lib/i18n";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Card, Kpi, Donut, ChartTooltip, money, SERIES, INK } from "@/components/dashboard/chart-kit";

interface Analytics {
  period_months: number;
  total: number;
  total_paid: number;
  total_outstanding: number;
  monthly: { month: string; amount: number }[];
  by_category: { category: string; total: number; count: number }[];
}

const MONTH_OPTIONS = [3, 6, 12, 24] as const;

type Translate = (key: string) => string;

const monthLabel = (ym: string, locale: string) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString(locale, { month: "short", year: "2-digit" });
};

/** A built-in category in the page's language; a clinic's own key as it was. */
const categoryLabel = (c: string, t: Translate) => {
  const translated = t(`expenses.${c}`);
  return translated === `expenses.${c}` ? c.charAt(0).toUpperCase() + c.slice(1) : translated;
};

/** A count of months, with the Arabic plural its number takes (up to 10 ashhur, 11 and up shahran). */
const monthsWord = (n: number, few: string, many: string, t: Translate) =>
  t(n >= 2 && n <= 10 ? few : many).replace("{n}", String(n));

export default function ExpensesReport() {
  const { t, language } = useTranslation();
  const locale = language === "ar" ? "ar-LB" : language === "fr" ? "fr-FR" : "en-US";
  const [months, setMonths] = useState<(typeof MONTH_OPTIONS)[number]>(12);
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiFetch(`/api/expenses/analytics?months=${months}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch(() => {
        if (!cancelled) toast.error(t("expReport.loadFailed"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [months]);

  const monthlyChart = (data?.monthly ?? []).map((m) => ({ label: monthLabel(m.month, locale), amount: m.amount }));
  const categorySlices = (data?.by_category ?? []).map((c, i) => ({
    key: c.category,
    label: categoryLabel(c.category, t),
    value: c.total,
    color: SERIES[i % SERIES.length],
    count: c.count,
  }));
  const avgPerMonth = data && data.period_months > 0 ? data.total / data.period_months : 0;

  return (
    <div>
      <div className="mb-6 inline-flex items-center gap-0.5 rounded-lg bg-ink-100 p-0.5">
        {MONTH_OPTIONS.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMonths(m)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              months === m ? "bg-white text-ink-900 ring-1 ring-ink-200" : "text-ink-500 hover:text-ink-900"
            }`}
          >
            {monthsWord(m, "expReport.periodFew", "expReport.periodMany", t)}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <LoadingSpinner label={t("expReport.loading")} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Kpi
              label={t("expReport.totalExpenses")}
              value={money(data?.total ?? 0)}
              sub={monthsWord(months, "expReport.lastMonthsFew", "expReport.lastMonthsMany", t)}
            />
            <Kpi label={t("expenses.paid")} value={money(data?.total_paid ?? 0)} tone="good" />
            <Kpi
              icon={<FaWallet />}
              label={t("expReport.outstanding")}
              value={money(data?.total_outstanding ?? 0)}
              tone={data && data.total_outstanding > 0 ? "warn" : "neutral"}
            />
            <Kpi label={t("expReport.avgPerMonth")} value={money(avgPerMonth)} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card
              title={t("expReport.monthlyTrend")}
              subtitle={
                monthlyChart.length === 1
                  ? t("expReport.monthsOne")
                  : monthsWord(monthlyChart.length, "expReport.monthsFew", "expReport.monthsMany", t)
              }
              className="lg:col-span-2"
            >
              {monthlyChart.every((m) => m.amount === 0) ? (
                <p className="flex h-64 items-center justify-center text-sm text-gray-400">
                  {t("expReport.empty")}
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer initialDimension={{ width: 1, height: 1 }} width="100%" height="100%">
                    <BarChart data={monthlyChart} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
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
                        name={t("expenses.title")}
                        fill={SERIES[1]}
                        radius={[6, 6, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card title={t("expReport.byCategory")}>
              <Donut
                slices={categorySlices}
                selected={selectedCategory}
                onSelect={(key) => setSelectedCategory((prev) => (prev === key ? null : key))}
                formatter={money}
                emptyLabel={t("expReport.empty")}
              />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
