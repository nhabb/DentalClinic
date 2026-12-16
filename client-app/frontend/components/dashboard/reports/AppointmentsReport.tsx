"use client";

// Appointments analytics sub-page.
//
// Backend contract (NestJS, see backend/src/doctor/appointments):
//   GET /api/appointments?limit=1000 → { data: Appointment[] }, each row
//   naming its doctor (users_appointments_doctor_idTousers), who may be an admin
// No aggregate/analytics endpoint exists for appointments, so — same as the
// cross-cutting dashboard (components/dashboard/DashboardAnalytics.tsx) —
// this page fetches the flat list and buckets/groups it client-side.

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { FaCalendarAlt, FaCheckCircle, FaUserSlash, FaBan } from "react-icons/fa";
import { apiFetch } from "@/lib/api/client";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import {
  Card,
  Kpi,
  Donut,
  HBars,
  ChartTooltip,
  SERIES,
  INK,
  APPT_STATUS_COLOR,
} from "@/components/dashboard/chart-kit";
import {
  RangeKey,
  RANGES,
  rangeBounds,
  bucketsFor,
  granularityFor,
  within,
  pct,
} from "@/components/dashboard/date-range";
import { useTranslation } from "@/lib/i18n";

interface Appt {
  id: number;
  date: string;
  status: string;
  type: string;
  /** 0 when the appointment names no doctor. */
  doctorId: number;
  /** From the row itself: the doctor may be an admin, whom /users/doctors does not list. Without the "Dr." title. */
  doctorName: string;
}

/** The doctor an appointment row names, as the API joins it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function doctorOf(a: any): { id: number; name: string } {
  const doc = a.users_appointments_doctor_idTousers;
  const id = Number(a.doctor_id ?? doc?.id ?? 0);
  const name = doc ? [doc.first_name, doc.last_name].filter(Boolean).join(" ") : "";
  return { id, name };
}

const RANGE_LABEL: Record<RangeKey, string> = {
  "7d": "rptCommon.range7d",
  "30d": "rptCommon.range30d",
  "90d": "rptCommon.range90d",
  "6m": "rptCommon.range6m",
  "12m": "rptCommon.range12m",
  all: "rptCommon.rangeAll",
};

/** The type an appointment with no reason is counted under; shown in the page's language. */
const CHECKUP = "Checkup";

const bucketLabel = (locale: string, b: { start: string; end: string }, g: ReturnType<typeof granularityFor>) => {
  const d = new Date(`${b.start}T12:00:00`);
  if (g === "month") return d.toLocaleDateString(locale, { month: "short", year: "2-digit" });
  return d.toLocaleDateString(locale, { month: "short", day: "numeric" });
};

export default function AppointmentsReport() {
  const { t, language } = useTranslation();
  const locale = language === "ar" ? "ar-LB" : language === "fr" ? "fr-FR" : "en-US";
  const [range, setRange] = useState<RangeKey>("6m");
  const [appointments, setAppointments] = useState<Appt[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiFetch("/api/appointments?limit=1000")
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((apptJson) => {
        if (cancelled) return;
        setAppointments(
          (Array.isArray(apptJson?.data) ? apptJson.data : []).map((a: any) => {
            // Only the appointment's own doctor: who booked it (created_by) may be a secretary.
            const doctor = doctorOf(a);
            return {
              id: Number(a.id),
              date: a.appointment_date ? String(a.appointment_date).slice(0, 10) : "",
              status: a.status,
              type: (a.reason || CHECKUP).replace(/^Rescheduled: /, ""),
              doctorId: doctor.id,
              doctorName: doctor.name,
            };
          }),
        );
      })
      .catch(() => {
        if (!cancelled) toast.error(t("rptAppointments.loadFailed"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const bounds = useMemo(() => rangeBounds(range), [range]);
  const earliest = useMemo(
    () => appointments.reduce<string | null>((min, a) => (a.date && (!min || a.date < min) ? a.date : min), null),
    [appointments],
  );

  const inRange = useMemo(
    () => appointments.filter((a) => within(a.date, bounds.start, bounds.end)),
    [appointments, bounds],
  );
  const inPrevRange = useMemo(
    () => (bounds.prevStart ? appointments.filter((a) => within(a.date, bounds.prevStart, bounds.prevEnd)) : []),
    [appointments, bounds],
  );

  /** Each doctor's name as their appointments carry it. */
  const doctorNames = useMemo(() => {
    const names = new Map<number, string>();
    for (const a of appointments) if (a.doctorName && !names.has(a.doctorId)) names.set(a.doctorId, a.doctorName);
    return names;
  }, [appointments]);
  const doctorName = (id: number) => {
    if (!id) return t("adminDashboard.home.unknownDoctor");
    const name = doctorNames.get(id);
    return name ? t("rptAppointments.drName").replace("{name}", name) : t("appointments.doctor");
  };
  /** A status in the app's words ("To confirm", "Done"…); one without a word is spelled from its code. */
  const statusName = (status: string) => {
    const key = `apptStatus.${status}`;
    const word = t(key);
    return word !== key ? word : status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  };

  const rate = (rows: Appt[], statuses: string[]) =>
    rows.length === 0 ? 0 : (rows.filter((a) => statuses.includes(a.status)).length / rows.length) * 100;

  const completionRate = rate(inRange, ["completed"]);
  const prevCompletionRate = rate(inPrevRange, ["completed"]);
  const noShowRate = rate(inRange, ["no_show"]);
  const prevNoShowRate = rate(inPrevRange, ["no_show"]);
  const cancelRate = rate(inRange, ["cancelled"]);
  const prevCancelRate = rate(inPrevRange, ["cancelled"]);

  const granularity = granularityFor(range);
  const buckets = useMemo(() => bucketsFor(range, bounds.start, bounds.end, earliest), [range, bounds, earliest]);
  const volumeChart = buckets.map((b) => ({
    label: bucketLabel(locale, b, granularity),
    count: inRange.filter((a) => within(a.date, b.start, b.end)).length,
  }));

  const statusCounts: Record<string, number> = {};
  inRange.forEach((a) => (statusCounts[a.status] = (statusCounts[a.status] ?? 0) + 1));
  const statusSlices = Object.entries(statusCounts).map(([status, count]) => ({
    key: status,
    label: statusName(status),
    value: count,
    color: APPT_STATUS_COLOR[status] ?? SERIES[0],
  }));

  const typeCounts: Record<string, number> = {};
  inRange.forEach((a) => (typeCounts[a.type] = (typeCounts[a.type] ?? 0) + 1));
  const typeRows = Object.entries(typeCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8)
    .map(([type, count], i) => ({
      key: type,
      label: type === CHECKUP ? t("rptAppointments.checkup") : type,
      value: count,
      color: SERIES[i % SERIES.length],
    }));

  const doctorCounts: Record<string, number> = {};
  inRange.forEach((a) => (doctorCounts[a.doctorId] = (doctorCounts[a.doctorId] ?? 0) + 1));
  const doctorSlices = Object.entries(doctorCounts).map(([id, count], i) => ({
    key: id,
    label: doctorName(Number(id)),
    value: count,
    color: SERIES[i % SERIES.length],
  }));

  const weekdayCounts = new Array(7).fill(0);
  inRange.forEach((a) => {
    if (a.date) weekdayCounts[new Date(`${a.date}T12:00:00`).getDay()]++;
  });
  const weekdayChart = weekdayCounts.map((count, i) => ({ label: t(`appointments.days.${i}`), count }));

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

      {loading && appointments.length === 0 ? (
        <LoadingSpinner label={t("rptAppointments.loading")} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Kpi
              label={t("adminDashboard.home.appointments")}
              value={inRange.length.toLocaleString()}
              delta={pct(inRange.length, inPrevRange.length)}
            />
            <Kpi
              label={t("rptAppointments.completionRate")}
              value={`${Math.round(completionRate)}%`}
              tone="good"
              delta={pct(completionRate, prevCompletionRate)}
            />
            <Kpi
              label={t("rptAppointments.noShowRate")}
              value={`${Math.round(noShowRate)}%`}
              tone={noShowRate > 10 ? "warn" : "neutral"}
              delta={pct(noShowRate, prevNoShowRate)}
            />
            <Kpi
              label={t("rptAppointments.cancellationRate")}
              value={`${Math.round(cancelRate)}%`}
              tone={cancelRate > 10 ? "bad" : "neutral"}
              delta={pct(cancelRate, prevCancelRate)}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
            <Card
              title={t("rptAppointments.volumeOverTime")}
              subtitle={
                inRange.length === 1
                  ? t("adminDashboard.home.oneAppointment")
                  : t("adminDashboard.home.nAppointments").replace("{n}", String(inRange.length))
              }
              className="lg:col-span-2"
            >
              {volumeChart.every((b) => b.count === 0) ? (
                <p className="flex h-64 items-center justify-center text-sm text-gray-400">
                  {t("adminDashboard.home.noAppointmentsInPeriod")}
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer initialDimension={{ width: 1, height: 1 }} width="100%" height="100%">
                    <BarChart data={volumeChart} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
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
                        name={t("adminDashboard.home.appointments")}
                        fill={SERIES[0]}
                        radius={[6, 6, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card title={t("rptCommon.byStatus")}>
              <Donut
                slices={statusSlices}
                selected={selectedStatus}
                onSelect={(key) => setSelectedStatus((prev) => (prev === key ? null : key))}
                emptyLabel={t("adminDashboard.home.noAppointmentsInPeriod")}
                hint={t("adminDashboard.home.total")}
              />
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card title={t("rptAppointments.byType")}>
              <HBars
                rows={typeRows}
                selected={selectedType}
                onSelect={(key) => setSelectedType((prev) => (prev === key ? null : key))}
                emptyLabel={t("adminDashboard.home.noAppointmentsInPeriod")}
              />
            </Card>

            <Card title={t("adminDashboard.home.byDoctor")}>
              <Donut
                slices={doctorSlices}
                selected={selectedDoctor}
                onSelect={(key) => setSelectedDoctor((prev) => (prev === key ? null : key))}
                emptyLabel={t("adminDashboard.home.noAppointmentsInPeriod")}
                hint={t("adminDashboard.home.total")}
              />
            </Card>

            <Card title={t("rptAppointments.busiestWeekday")}>
              {weekdayChart.every((d) => d.count === 0) ? (
                <p className="flex h-44 items-center justify-center text-sm text-gray-400">
                  {t("adminDashboard.home.noAppointmentsInPeriod")}
                </p>
              ) : (
                <div className="h-44">
                  <ResponsiveContainer initialDimension={{ width: 1, height: 1 }} width="100%" height="100%">
                    <BarChart data={weekdayChart} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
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
                        width={28}
                        allowDecimals={false}
                      />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar
                        dataKey="count"
                        name={t("adminDashboard.home.appointments")}
                        fill={SERIES[2]}
                        radius={[6, 6, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
