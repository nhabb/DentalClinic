"use client";

// Patients analytics sub-page.
//
// Backend contract (NestJS), so it stays exact however many patients there are:
//   GET /api/patients?limit=1&with_counts=true → counts.clinic: patients, active, completed visits
//   GET /api/patients/registrations           → new patients per day (the chart and "New patients")
//   GET /api/patient-records/report?from&to   → the period's records, slim (procedures + TeethReport),
//                                               read again when the period changes

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { FaUsers, FaUserCheck, FaUserPlus, FaCalendarCheck } from "react-icons/fa";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Card, Kpi, Donut, HBars, ChartTooltip, SERIES, INK, STATUS } from "@/components/dashboard/chart-kit";
import {
  RangeKey,
  RANGES,
  rangeBounds,
  bucketsFor,
  granularityFor,
  within,
  pct,
} from "@/components/dashboard/date-range";
import TeethReport, { type RecordRow } from "@/components/dashboard/TeethReport";
import {
  fetchClinicPatientCounts,
  fetchPatientRegistrations,
  fetchRecordsReport,
  type PatientDay,
} from "@/lib/api/patients";
import { useTranslation } from "@/lib/i18n";

const RANGE_LABEL: Record<RangeKey, string> = {
  "7d": "rptCommon.range7d",
  "30d": "rptCommon.range30d",
  "90d": "rptCommon.range90d",
  "6m": "rptCommon.range6m",
  "12m": "rptCommon.range12m",
  all: "rptCommon.rangeAll",
};

const bucketLabel = (locale: string, b: { start: string; end: string }, g: ReturnType<typeof granularityFor>) => {
  const d = new Date(`${b.start}T12:00:00`);
  if (g === "month") return d.toLocaleDateString(locale, { month: "short", year: "2-digit" });
  return d.toLocaleDateString(locale, { month: "short", day: "numeric" });
};

/** New patients registered between two days (inclusive). */
const newWithin = (days: PatientDay[], start: string | null, end: string | null) =>
  days.reduce((n, d) => n + (within(d.day, start, end) ? d.count : 0), 0);

export default function PatientsReport() {
  const { t, language } = useTranslation();
  const locale = language === "ar" ? "ar-LB" : language === "fr" ? "fr-FR" : "en-US";
  const [range, setRange] = useState<RangeKey>("12m");
  const [days, setDays] = useState<PatientDay[]>([]);
  const [totals, setTotals] = useState<{ patients: number; active: number; visits: number } | null>(null);
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [selectedProcedure, setSelectedProcedure] = useState<string | null>(null);

  // The totals and the new patients per day, once.
  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchClinicPatientCounts(), fetchPatientRegistrations()])
      .then(([counts, perDay]) => {
        if (cancelled) return;
        setTotals(counts);
        setDays(perDay);
      })
      .catch(() => {
        if (!cancelled) toast.error(t("rptPatients.loadFailed"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const bounds = useMemo(() => rangeBounds(range), [range]);

  // The period's records, read again when the period changes.
  useEffect(() => {
    let cancelled = false;
    fetchRecordsReport(bounds.start, bounds.end)
      .then(({ rows, patients }) => {
        if (cancelled) return;
        setRecords(
          rows.map((r) => ({
            id: r.id,
            date: r.date,
            tooth: r.tooth,
            procedure: r.procedure || "—",
            status: r.status,
            patientId: r.patient_id,
            patientName: patients[String(r.patient_id)] || `#${r.patient_id}`,
            doctorId: r.doctor_id,
          })),
        );
      })
      .catch(() => {
        if (!cancelled) toast.error(t("rptPatients.recordsFailed"));
      });
    return () => {
      cancelled = true;
    };
  }, [bounds.start, bounds.end]);

  const earliest = days[0]?.day ?? null;
  const newInRange = newWithin(days, bounds.start, bounds.end);
  const newInPrevRange = bounds.prevStart ? newWithin(days, bounds.prevStart, bounds.prevEnd) : 0;

  const total = totals?.patients ?? 0;
  const activeCount = totals?.active ?? 0;
  const inactiveCount = total - activeCount;
  const avgVisits = total > 0 ? (totals?.visits ?? 0) / total : 0;

  const granularity = granularityFor(range);
  const buckets = useMemo(() => bucketsFor(range, bounds.start, bounds.end, earliest), [range, bounds, earliest]);
  const registrationChart = buckets.map((b) => ({
    label: bucketLabel(locale, b, granularity),
    count: newWithin(days, b.start, b.end),
  }));

  const statusSlices = [
    { key: "active", label: t("common.active"), value: activeCount, color: STATUS.good },
    { key: "inactive", label: t("common.inactive"), value: inactiveCount, color: INK.muted },
  ].filter((s) => s.value > 0);

  // The report holds only this period's records.
  const recordsInRange = records;
  const procedureCounts: Record<string, number> = {};
  recordsInRange.forEach((r) => (procedureCounts[r.procedure] = (procedureCounts[r.procedure] ?? 0) + 1));
  const procedureRows = Object.entries(procedureCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8)
    .map(([proc, count], i) => ({ key: proc, label: proc, value: count, color: SERIES[i % SERIES.length] }));

  return (
    <div>
      <div className="mb-6 inline-flex items-center gap-0.5 rounded-lg bg-ink-100 p-0.5">
        {RANGES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRange(r)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              range === r ? "bg-white text-ink-900 ring-1 ring-ink-200" : "text-ink-500 hover:text-ink-900"
            }`}
          >
            {t(RANGE_LABEL[r])}
          </button>
        ))}
      </div>

      {loading && !totals ? (
        <LoadingSpinner label={t("rptPatients.loading")} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Kpi label={t("rptPatients.totalPatients")} value={total.toLocaleString()} />
            <Kpi
              label={t("common.active")}
              value={`${activeCount.toLocaleString()} (${total ? Math.round((activeCount / total) * 100) : 0}%)`}
              tone="good"
            />
            <Kpi label={t("adminDashboard.home.newPatients")} value={newInRange.toLocaleString()} delta={pct(newInRange, newInPrevRange)} />
            <Kpi label={t("rptPatients.avgVisits")} value={avgVisits.toFixed(1)} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
            <Card
              title={t("rptPatients.registrations")}
              subtitle={t("rptPatients.nInPeriod").replace("{n}", String(newInRange))}
              className="lg:col-span-2"
            >
              {registrationChart.every((b) => b.count === 0) ? (
                <p className="flex h-64 items-center justify-center text-sm text-gray-400">
                  {t("rptPatients.noRegistrations")}
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer initialDimension={{ width: 1, height: 1 }} width="100%" height="100%">
                    <BarChart data={registrationChart} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={INK.grid} vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: INK.muted }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: INK.muted }}
                        axisLine={false}
                        tickLine={false}
                        width={32}
                        allowDecimals={false}
                      />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar
                        dataKey="count"
                        name={t("adminDashboard.home.newPatients")}
                        fill={SERIES[0]}
                        radius={[6, 6, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card title={t("rptPatients.activeVsInactive")}>
              <Donut
                slices={statusSlices}
                selected={selectedStatus}
                onSelect={(key) => setSelectedStatus((prev) => (prev === key ? null : key))}
                emptyLabel={t("patients.noPatientsYet")}
                hint={t("adminDashboard.home.total")}
              />
            </Card>
          </div>

          <Card title={t("rptPatients.topProcedures")} subtitle={t("rptPatients.topProceduresHint")} className="mb-5">
            <HBars
              rows={procedureRows}
              selected={selectedProcedure}
              onSelect={(key) => setSelectedProcedure((prev) => (prev === key ? null : key))}
              emptyLabel={t("rptPatients.noRecords")}
            />
          </Card>

          {/* TeethReport renders its own card chrome (header, legend, 3D
           * canvas) — it's meant to stand alone, not nest inside Card. */}
          <TeethReport records={recordsInRange} />
        </>
      )}
    </div>
  );
}
