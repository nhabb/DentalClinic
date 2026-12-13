"use client";

// Patients analytics sub-page.
//
// Backend contract (NestJS), so it stays exact however many patients there are:
//   GET /api/patients?limit=1&with_counts=true → counts.clinic: patients, active, completed visits
//   GET /api/patients/registrations           → new patients per day (the chart and "New patients")
//   GET /api/patient-records/report?from&to   → the period's records, slim (procedures + TeethReport),
//                                               read again when the period changes

import { DashboardTabs } from "@/components/dashboard/DashboardTabs";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { FaUsers, FaUserCheck, FaUserPlus, FaCalendarCheck } from "react-icons/fa";
import AdminSidebar from "@/components/ui/AdminSidebar";
import { AdminPageHeader } from "@/components/ui/AdminPageHeader";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Card, Kpi, Donut, HBars, ChartTooltip, SERIES, INK, STATUS } from "@/components/dashboard/chart-kit";
import { RangeKey, RANGES, rangeBounds, bucketsFor, granularityFor, within, pct } from "@/components/dashboard/date-range";
import TeethReport, { type RecordRow } from "@/components/dashboard/TeethReport";
import { useSignOut } from "@/lib/auth/useSignOut";
import {
  fetchClinicPatientCounts,
  fetchPatientRegistrations,
  fetchRecordsReport,
  type PatientDay,
} from "@/lib/api/patients";

const RANGE_LABEL: Record<RangeKey, string> = { "7d": "7D", "30d": "30D", "90d": "90D", "6m": "6M", "12m": "12M", all: "All" };

const bucketLabel = (b: { start: string; end: string }, g: ReturnType<typeof granularityFor>) => {
  const d = new Date(`${b.start}T12:00:00`);
  if (g === "month") return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

/** New patients registered between two days (inclusive). */
const newWithin = (days: PatientDay[], start: string | null, end: string | null) =>
  days.reduce((n, d) => n + (within(d.day, start, end) ? d.count : 0), 0);

export default function PatientsAnalyticsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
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
        if (!cancelled) toast.error("Failed to load patient analytics.");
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
        if (!cancelled) toast.error("Failed to load the period's dental records.");
      });
    return () => {
      cancelled = true;
    };
  }, [bounds.start, bounds.end]);

  const handleLogout = useSignOut();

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
    label: bucketLabel(b, granularity),
    count: newWithin(days, b.start, b.end),
  }));

  const statusSlices = [
    { key: "active", label: "Active", value: activeCount, color: STATUS.good },
    { key: "inactive", label: "Inactive", value: inactiveCount, color: INK.muted },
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
    <div className="min-h-screen bg-white flex">
      <AdminSidebar sidebarOpen={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col min-w-0">
        <AdminPageHeader
          back={{ href: "/admin" }}
          title="Patient analytics"
          actions={[{ key: "back", label: "Back to Patients", icon: <FaUsers />, href: "/admin/patients" }]}
        />

        <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          <DashboardTabs className="mb-6" />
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
                {RANGE_LABEL[r]}
              </button>
            ))}
          </div>

          {loading && !totals ? (
            <LoadingSpinner label="Loading patient analytics" />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <Kpi label="Total patients" value={total.toLocaleString()} />
                <Kpi label="Active" value={`${activeCount.toLocaleString()} (${total ? Math.round((activeCount / total) * 100) : 0}%)`} tone="good" />
                <Kpi label="New patients" value={newInRange.toLocaleString()} delta={pct(newInRange, newInPrevRange)} />
                <Kpi label="Avg visits / patient" value={avgVisits.toFixed(1)} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
                <Card title="New patient registrations" subtitle={`${newInRange} in this period`} className="lg:col-span-2">
                  {registrationChart.every((b) => b.count === 0) ? (
                    <p className="flex h-64 items-center justify-center text-sm text-gray-400">No registrations in this period.</p>
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer initialDimension={{ width: 1, height: 1 }} width="100%" height="100%">
                        <BarChart data={registrationChart} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={INK.grid} vertical={false} />
                          <XAxis dataKey="label" tick={{ fontSize: 11, fill: INK.muted }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 11, fill: INK.muted }} axisLine={false} tickLine={false} width={32} allowDecimals={false} />
                          <Tooltip content={<ChartTooltip />} />
                          <Bar dataKey="count" name="New patients" fill={SERIES[0]} radius={[6, 6, 0, 0]} isAnimationActive={false} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </Card>

                <Card title="Active vs inactive">
                  <Donut
                    slices={statusSlices}
                    selected={selectedStatus}
                    onSelect={(key) => setSelectedStatus((prev) => (prev === key ? null : key))}
                    emptyLabel="No patients yet."
                    hint="total"
                  />
                </Card>
              </div>

              <Card title="Top procedures" subtitle="This period, clinic-wide" className="mb-5">
                <HBars
                  rows={procedureRows}
                  selected={selectedProcedure}
                  onSelect={(key) => setSelectedProcedure((prev) => (prev === key ? null : key))}
                  emptyLabel="No dental records in this period."
                />
              </Card>

              {/* TeethReport renders its own card chrome (header, legend, 3D
               * canvas) — it's meant to stand alone, not nest inside Card. */}
              <TeethReport records={recordsInRange} />
            </>
          )}
        </main>
      </div>
    </div>
  );
}
