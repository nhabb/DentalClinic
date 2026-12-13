"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import { FaTimes } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { request } from "@/lib/api/request";
import { fetchPatientRegistrations } from "@/lib/api/patients";
import { ChartTooltip, ComparedLine, EXPENSE, INCOME, INK, NET, money } from "@/components/dashboard/chart-kit";
import { bucketsFor, dayOf, granularityFor, pct, rangeBounds, within, type RangeKey } from "@/components/dashboard/date-range";

/* ──────────────────────────────────────────────────────────────────────────
 * The period part of the dashboard: four figures, money in and out, the
 * appointments over time (and per doctor when there are several), and the
 * way to the full reports. It loads its own rows for the period on show, so
 * the morning view (today, what needs attention) never waits for history.
 * ────────────────────────────────────────────────────────────────────────── */

/** Which data sets the signed-in role may read; a figure it may not read is not shown. */
export interface PeriodAccess {
  appointments: boolean;
  payments: boolean;
  expenses: boolean;
  patients: boolean;
}

interface ApptRow { date: string; status: string; doctorId: number; doctorName: string }
/** Money moved on a day: a payment is positive, a refund negative (received = payments − refunds). */
interface MoneyRow { date: string; amount: number }
/** New patients on one day of the clinic's calendar (GET /patients/registrations). */
interface PatientDay { day: string; count: number }

interface PeriodRows {
  /** The period itself. */
  appointments?: ApptRow[];
  /** Appointments that held their time in the period before, or null when unknown. */
  prevAppointments?: number | null;
  /** The period and the one before it, for the comparison. */
  payments?: MoneyRow[];
  expenses?: MoneyRow[];
}

const RANGES: RangeKey[] = ["7d", "30d", "90d", "12m"];
const DEFAULT_RANGE: RangeKey = "30d";
/** Statuses that no longer hold a time: moved to another one, or called off. */
const NOT_HELD = new Set(["cancelled", "postponed"]);
const PAGE_SIZE = 2000;
const MAX_PAGES = 20;
const PAYMENTS_LIMIT = 10000;
/** Written out in full so Tailwind sees each class: one column per figure on a wide screen. */
const LG_COLUMNS: Record<number, string> = { 1: "lg:grid-cols-1", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rowsOf = (json: any): any[] => (Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : []);
const day = (v: unknown) => (typeof v === "string" ? v.slice(0, 10) : "");

/**
 * Every row of a paged list. The appointments list comes oldest first, so a
 * single page with a limit would drop the most recent days of a busy clinic.
 */
async function fetchAllPages(path: string, signal: AbortSignal) {
  const sep = path.includes("?") ? "&" : "?";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const first = await request<any>(`${path}${sep}page=1&limit=${PAGE_SIZE}`, { signal });
  const pages = Math.min(Number(first?.meta?.totalPages ?? 1) || 1, MAX_PAGES);
  if (pages <= 1) return rowsOf(first);
  const rest = await Promise.all(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Array.from({ length: pages - 1 }, (_, i) => request<any>(`${path}${sep}page=${i + 2}&limit=${PAGE_SIZE}`, { signal })),
  );
  return rowsOf(first).concat(...rest.map(rowsOf));
}

const sumWithin = (rows: MoneyRow[], start: string | null, end: string | null) =>
  rows.reduce((s, r) => s + (within(r.date, start, end) ? r.amount : 0), 0);
const patientsWithin = (days: PatientDay[], start: string | null, end: string | null) =>
  days.reduce((n, d) => n + (within(d.day, start, end) ? d.count : 0), 0);

interface Bucket { start: string; end: string; label: string }

export default function DashboardAnalytics({ access }: { access: PeriodAccess }) {
  const { t, language } = useTranslation();
  const locale = language === "ar" ? "ar-LB" : language === "fr" ? "fr-FR" : "en-US";
  const h = (key: string) => t(`adminDashboard.home.${key}`);

  const [range, setRange] = useState<RangeKey>(DEFAULT_RANGE);
  const [bucket, setBucket] = useState<Bucket | null>(null);
  const [doctorId, setDoctorId] = useState<number | null>(null);
  const [rows, setRows] = useState<Partial<Record<RangeKey, PeriodRows>>>({});
  const [patients, setPatients] = useState<PatientDay[] | undefined>(access.patients ? undefined : []);
  const requested = useRef(new Set<RangeKey>());

  // The rows of a period are read when it is first shown, then kept.
  useEffect(() => {
    if (requested.current.has(range)) return;
    requested.current.add(range);
    const abort = new AbortController();
    const b = rangeBounds(range);
    const from = b.prevStart ?? b.start ?? b.end;
    const parts = 4;
    let finished = 0;
    const put = <K extends keyof PeriodRows>(key: K, value: PeriodRows[K]) => {
      if (abort.signal.aborted) return;
      finished += 1;
      setRows((all) => ({ ...all, [range]: { ...all[range], [key]: value } }));
    };
    const load = async <K extends keyof PeriodRows>(key: K, allowed: boolean, empty: PeriodRows[K], read: () => Promise<PeriodRows[K]>) => {
      if (!allowed) return put(key, empty);
      try {
        put(key, await read());
      } catch (e) {
        if (abort.signal.aborted) return;
        console.error(`Dashboard: could not load ${key}`, e);
        put(key, empty);
      }
    };

    load("appointments", access.appointments, [], async () =>
      (await fetchAllPages(`/api/appointments?from=${b.start}&to=${b.end}`, abort.signal)).map((a) => {
        const doctor = a.users_appointments_doctor_idTousers;
        return {
          date: day(a.appointment_date),
          status: String(a.status ?? "scheduled"),
          doctorId: Number(a.doctor_id ?? 0),
          // The name comes with the appointment: the doctor may be the clinic's
          // admin, whom the public doctor list (GET /users/doctors) leaves out.
          doctorName: doctor ? `Dr. ${doctor.first_name ?? ""} ${doctor.last_name ?? ""}`.trim() : "",
        };
      }),
    );
    load("prevAppointments", access.appointments && !!b.prevStart, null, async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const json = await request<any>(`/api/appointments?from=${b.prevStart}&to=${b.prevEnd}&limit=1&with_counts=true`, { signal: abort.signal });
      const byStatus: Record<string, number> = json?.meta?.counts?.status ?? {};
      const total = Number(json?.meta?.total ?? 0);
      return total - Number(byStatus.cancelled ?? 0) - Number(byStatus.postponed ?? 0);
    });
    load("payments", access.payments, [], async () =>
      rowsOf(await request(`/api/billing/invoice-payments?from=${from}&to=${b.end}&limit=${PAYMENTS_LIMIT}`, { signal: abort.signal })).map((p) => ({
        date: day(p.payment_date || p.created_at),
        amount: (p.kind === "refund" ? -1 : 1) * Number(p.amount ?? 0),
      })),
    );
    load("expenses", access.expenses, [], async () =>
      (await fetchAllPages(`/api/expenses?from=${from}&to=${b.end}`, abort.signal)).map((e) => ({
        date: day(e.expense_date || e.created_at),
        amount: Number(e.amount ?? 0),
      })),
    );

    return () => {
      if (finished >= parts) return;
      // Left before it all arrived: forget it, so showing the period again reads it again.
      abort.abort();
      requested.current.delete(range);
      setRows((all) => {
        const next = { ...all };
        delete next[range];
        return next;
      });
    };
  }, [range, access.appointments, access.payments, access.expenses]);

  useEffect(() => {
    if (!access.patients) return;
    let alive = true;
    fetchPatientRegistrations()
      .then((days) => alive && setPatients(days))
      .catch((e) => {
        console.error("Dashboard: could not load new patients", e);
        if (alive) setPatients([]);
      });
    return () => {
      alive = false;
    };
  }, [access.patients]);

  const data = rows[range] ?? {};
  const bounds = useMemo(() => rangeBounds(range), [range]);
  const start = bucket?.start ?? bounds.start;
  const end = bucket?.end ?? bounds.end;
  const compare = !bucket;

  const held = useMemo(() => (data.appointments ?? []).filter((a) => !NOT_HELD.has(a.status)), [data.appointments]);
  const heldFor = (list: ApptRow[]) => (doctorId === null ? list : list.filter((a) => a.doctorId === doctorId));

  /* The four figures, for the period or the bar picked in a chart */
  const figures = useMemo(() => {
    const appts = heldFor(held).filter((a) => within(a.date, start, end)).length;
    const payments = data.payments ?? [];
    const expenses = data.expenses ?? [];
    const received = sumWithin(payments, start, end);
    const spent = sumWithin(expenses, start, end);
    const newPatients = patientsWithin(patients ?? [], start, end);
    const ps = bounds.prevStart;
    const pe = bounds.prevEnd;
    const prevAppts = compare && doctorId === null ? data.prevAppointments ?? null : null;
    return {
      appts,
      received,
      spent,
      net: received - spent,
      newPatients,
      dAppts: prevAppts === null ? null : pct(appts, prevAppts),
      dReceived: compare && ps ? pct(received, sumWithin(payments, ps, pe)) : null,
      dSpent: compare && ps ? pct(spent, sumWithin(expenses, ps, pe)) : null,
      dPatients: compare && ps ? pct(newPatients, patientsWithin(patients ?? [], ps, pe)) : null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [held, data, patients, start, end, bounds, compare, doctorId]);

  /* One bar per day, week or month of the period */
  const series = useMemo(() => {
    const g = granularityFor(range);
    const buckets = bucketsFor(range, bounds.start, bounds.end, null).map((b) => ({
      // The first month can begin before the period: count only from its first day.
      start: bounds.start && b.start < bounds.start ? bounds.start : b.start,
      end: b.end,
    }));
    const short = (d: string) => dayOf(d).toLocaleDateString(locale, { day: "numeric", month: "short" });
    // Twelve months back reaches the same month a year ago: the year tells the two apart.
    const monthLabel: Intl.DateTimeFormatOptions =
      buckets.length > 12 ? { month: "short", year: "2-digit" } : { month: "short" };
    const appts = heldFor(held);
    return buckets.map((b) => {
      const label = g === "month" ? dayOf(b.end).toLocaleDateString(locale, monthLabel) : short(b.start);
      const fullLabel =
        g === "day" ? short(b.start)
        : g === "week" ? `${short(b.start)} – ${short(b.end)}`
        : dayOf(b.end).toLocaleDateString(locale, { month: "long", year: "numeric" });
      const received = sumWithin(data.payments ?? [], b.start, b.end);
      const spent = sumWithin(data.expenses ?? [], b.start, b.end);
      return {
        key: b.start,
        start: b.start,
        end: b.end,
        label,
        fullLabel,
        received,
        expenses: spent,
        net: received - spent,
        appts: appts.filter((a) => within(a.date, b.start, b.end)).length,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, bounds, held, data.payments, data.expenses, doctorId, locale]);

  /* Appointments per doctor over the period (the bar picked narrows it, the doctor picked does not) */
  const byDoctor = useMemo(() => {
    const counts = new Map<number, { name: string; value: number }>();
    for (const a of held) {
      if (!within(a.date, start, end)) continue;
      const row = counts.get(a.doctorId) ?? { name: a.doctorName || h("unknownDoctor"), value: 0 };
      row.value += 1;
      counts.set(a.doctorId, row);
    }
    return Array.from(counts, ([id, r]) => ({ id, ...r })).sort((x, y) => y.value - x.value || x.name.localeCompare(y.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [held, start, end, language]);
  // Worth a list only when the clinic has more than one doctor seeing patients in the period.
  const doctorsInPeriod = useMemo(() => new Set(held.map((a) => a.doctorId)).size, [held]);
  const showDoctors = access.appointments && doctorsInPeriod > 1;
  const doctorName = (id: number) => held.find((a) => a.doctorId === id)?.doctorName || h("unknownDoctor");

  const pickBucket = (d: unknown) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const row = (d as any)?.payload ?? d;
    if (!row?.start) return;
    setBucket((cur) => (cur?.start === row.start ? null : { start: row.start, end: row.end, label: row.fullLabel }));
  };
  const chooseRange = (r: RangeKey) => {
    setRange(r);
    setBucket(null);
  };
  const filtered = bucket !== null || doctorId !== null;

  const moneyLoading = (access.payments && !data.payments) || (access.expenses && !data.expenses);
  const apptLoading = access.appointments && !data.appointments;
  const showMoney = access.payments || access.expenses;
  const hasMoney = series.some((s) => s.received !== 0 || s.expenses !== 0);
  const hasAppts = series.some((s) => s.appts > 0);
  const axisTick = { fontSize: 11, fill: INK.muted };
  const axisMoney = (v: number) => `${v < 0 ? "−" : ""}$${Math.abs(v) >= 1000 ? `${Math.round(Math.abs(v) / 1000)}k` : Math.abs(v)}`;
  const dim = (key: string) => (bucket && bucket.start !== key ? 0.35 : 1);

  const figureItems: { key: string; label: string; value: string; delta: number | null; loading: boolean }[] = [];
  if (access.appointments) figureItems.push({ key: "appts", label: h("appointments"), value: figures.appts.toLocaleString(), delta: figures.dAppts, loading: !!apptLoading });
  if (access.patients) figureItems.push({ key: "patients", label: h("newPatients"), value: figures.newPatients.toLocaleString(), delta: figures.dPatients, loading: patients === undefined });
  if (access.payments) figureItems.push({ key: "received", label: h("received"), value: money(figures.received), delta: figures.dReceived, loading: !data.payments });
  if (access.expenses) figureItems.push({ key: "expenses", label: h("expenses"), value: money(figures.spent), delta: figures.dSpent, loading: !data.expenses });

  if (figureItems.length === 0) return null;

  return (
    <section aria-labelledby="dashboard-period" className="space-y-6">
      {/* Heading, period and what the figures are narrowed to */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="dashboard-period" className="font-sans text-base font-semibold tracking-normal text-ink-900">
            {h("overview")}
          </h2>
          <div className="flex w-full rounded-lg border border-ink-200 bg-ink-50 p-0.5 sm:w-auto" role="group" aria-label={t("adminDashboard.period")}>
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => chooseRange(r)}
                aria-pressed={range === r}
                className={cn(
                  "h-8 flex-1 whitespace-nowrap rounded-md px-2 text-[13px] font-medium sm:flex-none sm:px-3",
                  range === r ? "bg-white text-ink-900 ring-1 ring-ink-200" : "text-ink-600 hover:text-ink-900",
                )}
              >
                {t(`adminDashboard.range_${r}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="flex min-h-7 flex-wrap items-center gap-2 text-[13px]">
          {!filtered ? (
            <span className="text-ink-500">{h("clickBarHint")}</span>
          ) : (
            <>
              <span className="text-ink-500">{h("showing")}</span>
              {bucket && (
                <button type="button" onClick={() => setBucket(null)} title={h("remove")} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-ink-200 bg-white px-2 font-medium text-ink-800 hover:bg-ink-50">
                  {bucket.label}
                  <FaTimes className="text-[10px] text-ink-400" aria-hidden />
                </button>
              )}
              {doctorId !== null && (
                <button type="button" onClick={() => setDoctorId(null)} title={h("remove")} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-ink-200 bg-white px-2 font-medium text-ink-800 hover:bg-ink-50">
                  {doctorName(doctorId)}
                  <FaTimes className="text-[10px] text-ink-400" aria-hidden />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setBucket(null);
                  setDoctorId(null);
                }}
                className="h-7 px-1 font-medium text-brand-700 hover:underline"
              >
                {t("adminDashboard.clearAll")}
              </button>
            </>
          )}
        </div>
      </div>

      {/* The figures: side by side, hairlines between them, no boxes */}
      <dl className={cn("grid grid-cols-2 gap-y-5", LG_COLUMNS[figureItems.length])}>
        {figureItems.map((f, i) => (
          <div
            key={f.key}
            className={cn("min-w-0 pe-4", i % 2 === 1 ? "border-s border-ink-200 ps-4" : i > 0 && "lg:border-s lg:border-ink-200 lg:ps-4")}
          >
            <dt className="truncate text-[13px] text-ink-500">{f.label}</dt>
            <dd>
              {f.loading ? (
                <span className="mt-1.5 block h-7 w-20 rounded bg-ink-100" aria-busy="true" />
              ) : (
                <>
                  <span className="mt-1 block text-2xl font-semibold tabular-nums tracking-tight text-ink-900">{f.value}</span>
                  <ComparedLine delta={f.delta} />
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>

      {/* Money in and out */}
      {showMoney && (
        <div className="min-w-0 rounded-lg border border-ink-200 bg-white p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
            <div>
              <h3 className="font-sans text-sm font-semibold tracking-normal text-ink-900">{h("incomeAndExpenses")}</h3>
              {access.payments && access.expenses && !moneyLoading && (
                <p className="mt-0.5 text-[13px] text-ink-500">
                  {h("net")} <span className="font-medium tabular-nums text-ink-900">{money(figures.net)}</span>
                </p>
              )}
            </div>
            <div className="flex items-center gap-4 text-xs text-ink-500">
              {access.payments && <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: INCOME }} />{h("received")}</span>}
              {access.expenses && <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: EXPENSE }} />{h("expenses")}</span>}
              {access.payments && access.expenses && <span className="inline-flex items-center gap-1.5"><span className="h-0 w-3 border-t border-dashed" style={{ borderColor: NET }} />{h("net")}</span>}
            </div>
          </div>
          {moneyLoading ? (
            <div className="h-[240px] rounded-md bg-ink-50" aria-busy="true" />
          ) : hasMoney ? (
            <ResponsiveContainer initialDimension={{ width: 1, height: 1 }} width="100%" height={240}>
              <ComposedChart data={series} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barGap={2} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke={INK.grid} />
                <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={12} />
                <YAxis tick={axisTick} tickLine={false} axisLine={false} width={48} tickFormatter={axisMoney} />
                <Tooltip cursor={{ fill: INK.grid, opacity: 0.6 }} content={<ChartTooltip formatter={money} />} />
                {access.payments && (
                  <Bar dataKey="received" name={h("received")} fill={INCOME} radius={[2, 2, 0, 0]} maxBarSize={20} isAnimationActive={false} className="cursor-pointer" onClick={pickBucket}>
                    {series.map((s) => <Cell key={s.key} opacity={dim(s.start)} />)}
                  </Bar>
                )}
                {access.expenses && (
                  <Bar dataKey="expenses" name={h("expenses")} fill={EXPENSE} radius={[2, 2, 0, 0]} maxBarSize={20} isAnimationActive={false} className="cursor-pointer" onClick={pickBucket}>
                    {series.map((s) => <Cell key={s.key} opacity={dim(s.start)} />)}
                  </Bar>
                )}
                {access.payments && access.expenses && (
                  <Line type="monotone" dataKey="net" name={h("net")} stroke={NET} strokeWidth={1.5} strokeDasharray="4 3" dot={false} activeDot={{ r: 3 }} isAnimationActive={false} />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-16 text-center text-sm text-ink-500">{h("noMoneyInPeriod")}</p>
          )}
        </div>
      )}

      {/* Appointments over time, and per doctor */}
      {access.appointments && (
        <div className={cn("grid gap-6", showDoctors && "xl:grid-cols-[minmax(0,1fr)_20rem]")}>
          <div className="min-w-0 rounded-lg border border-ink-200 bg-white p-4 sm:p-5">
            <div className="mb-4">
              <h3 className="font-sans text-sm font-semibold tracking-normal text-ink-900">{h("appointmentsOverTime")}</h3>
              {doctorId !== null && <p className="mt-0.5 text-[13px] text-ink-500">{doctorName(doctorId)}</p>}
            </div>
            {apptLoading ? (
              <div className="h-[200px] rounded-md bg-ink-50" aria-busy="true" />
            ) : hasAppts ? (
              <ResponsiveContainer initialDimension={{ width: 1, height: 1 }} width="100%" height={200}>
                <BarChart data={series} margin={{ top: 8, right: 4, left: -16, bottom: 0 }} barCategoryGap="28%">
                  <CartesianGrid vertical={false} stroke={INK.grid} />
                  <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={12} />
                  <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip cursor={{ fill: INK.grid, opacity: 0.6 }} content={<ChartTooltip />} />
                  <Bar dataKey="appts" name={h("appointments")} fill={INCOME} radius={[2, 2, 0, 0]} maxBarSize={22} isAnimationActive={false} className="cursor-pointer" onClick={pickBucket}>
                    {series.map((s) => <Cell key={s.key} opacity={dim(s.start)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-14 text-center text-sm text-ink-500">{h("noAppointmentsInPeriod")}</p>
            )}
          </div>

          {showDoctors && (
            <div className="min-w-0 rounded-lg border border-ink-200 bg-white p-4 sm:p-5">
              <h3 className="mb-3 font-sans text-sm font-semibold tracking-normal text-ink-900">{h("byDoctor")}</h3>
              {byDoctor.length === 0 ? (
                <p className="text-sm text-ink-500">{h("noAppointmentsInPeriod")}</p>
              ) : (
                <ul className="space-y-1">
                  {byDoctor.map((d) => {
                    const active = doctorId === d.id;
                    const max = byDoctor[0].value || 1;
                    return (
                      <li key={d.id}>
                        <button
                          type="button"
                          onClick={() => setDoctorId(active ? null : d.id)}
                          aria-pressed={active}
                          className={cn("w-full rounded-md px-1.5 py-1.5 text-start hover:bg-ink-50", active && "bg-ink-50", doctorId !== null && !active && "opacity-50")}
                        >
                          <span className="mb-1 flex items-center justify-between gap-2 text-[13px]">
                            <span className={cn("truncate", active ? "font-medium text-ink-900" : "text-ink-700")}>{d.name}</span>
                            <span className="tabular-nums text-ink-900">{d.value.toLocaleString()}</span>
                          </span>
                          <span className="block h-1.5 w-full overflow-hidden rounded-sm bg-ink-100">
                            <span className="block h-full rounded-sm" style={{ width: `${(d.value / max) * 100}%`, background: INCOME }} />
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
