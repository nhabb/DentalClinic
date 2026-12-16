"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { FaChevronLeft, FaChevronRight, FaPlus } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/FormField";
import { AddAppointmentModal, type AppointmentPreset } from "@/components/patients/AddAppointmentModal";
import { AppointmentDetailsModal } from "@/components/appointments/AppointmentDetailsModal";
import { CalendarMonth } from "@/components/appointments/CalendarMonth";
import { CalendarTimeGrid, type GridColumn } from "@/components/appointments/CalendarTimeGrid";
import { MoveAppointmentModal, type PendingMove } from "@/components/appointments/MoveAppointmentModal";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import { usePermissions } from "@/lib/permissions";
import { useTranslation } from "@/lib/i18n";
import {
  fetchAppointmentsBetween,
  loadBookableDoctors,
  retimeAppointment,
  type DoctorOption,
} from "@/lib/api/appointments";
import {
  STATUS_ORDER,
  dayKey,
  daysOf,
  fromDayKey,
  hhmm,
  hoursOf,
  isUpcoming,
  statusLook,
  stepped,
  titleOf,
  toCalAppointment,
  toMinutes,
  type CalAppointment,
  type CalendarView,
  type MovedLink,
} from "@/lib/appointments/calendar";

/** Each view and its word (an i18n key). */
const VIEWS: { value: CalendarView; label: string }[] = [
  { value: "month", label: "deskCalendar.month" },
  { value: "week", label: "deskCalendar.week" },
  { value: "day", label: "deskCalendar.day" },
];

/** The words of the previous and next buttons, per view (i18n keys). */
const STEP_WORD: Record<CalendarView, { previous: string; next: string }> = {
  month: { previous: "deskCalendar.previousMonth", next: "deskCalendar.nextMonth" },
  week: { previous: "deskCalendar.previousWeek", next: "deskCalendar.nextWeek" },
  day: { previous: "appointments.previousDay", next: "appointments.nextDay" },
};

/** The view a person last used, kept in their browser only. */
const VIEW_KEY = "bs_calendar_view";
/** Other desks book too: the calendar reads again this often while open. */
const REFRESH_MS = 120_000;

function rememberedView(): CalendarView {
  try {
    const v = localStorage.getItem(VIEW_KEY);
    return v === "month" || v === "week" || v === "day" ? v : "week";
  } catch {
    return "week";
  }
}

/**
 * Every appointment of the clinic on one calendar: a month at a glance, a
 * week or a day on a time grid (in the day view, one column per doctor).
 * Each status has its colour (to confirm, confirmed, done, postponed,
 * cancelled, no-show), and the legend hides or shows each one. A click on an
 * appointment opens it; a click on an empty time adds one there.
 */
export function AppointmentsCalendar() {
  const { can } = usePermissions();
  const { t, language } = useTranslation();
  const canAdd = can("appointments:create");
  const canEdit = can("appointments:edit");

  const [view, setView] = useState<CalendarView>("week");
  const [anchor, setAnchor] = useState(() => new Date());
  const [doctorFilter, setDoctorFilter] = useState("");
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [rows, setRows] = useState<CalAppointment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [selected, setSelected] = useState<CalAppointment | null>(null);
  const [focusId, setFocusId] = useState<number | null>(null);
  const [adding, setAdding] = useState<AppointmentPreset | null>(null);
  const [pendingMove, setPendingMove] = useState<PendingMove | null>(null);
  // Nothing is written back to the address bar until it has been read.
  const [addressRead, setAddressRead] = useState(false);

  // The address bar can open a view, a day and a doctor (?view=day&date=2026-12-11&doctor=8);
  // read once in an effect, since the page is first rendered on the server.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const v = q.get("view");
    setView(v === "month" || v === "week" || v === "day" ? v : rememberedView());
    const d = q.get("date");
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) setAnchor(fromDayKey(d));
    const doc = q.get("doctor");
    if (doc) setDoctorFilter(doc);
    setAddressRead(true);
  }, []);

  useEffect(() => {
    if (!addressRead) return;
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      /* a private window: the view is simply not remembered */
    }
    const q = new URLSearchParams({ view, date: dayKey(anchor), ...(doctorFilter ? { doctor: doctorFilter } : {}) });
    window.history.replaceState(null, "", `${window.location.pathname}?${q}`);
  }, [addressRead, view, anchor, doctorFilter]);

  useEffect(() => {
    loadBookableDoctors()
      .then(setDoctors)
      .catch(() => setDoctors([]));
  }, []);

  const days = useMemo(() => daysOf(view, anchor), [view, anchor]);
  const from = dayKey(days[0]);
  const to = dayKey(days[days.length - 1]);

  // Only the newest read may land: clicking "next" twice, or a refresh still
  // on its way, must not leave one range's appointments under another's title.
  const latest = useRef(0);
  // Which range and doctor the rows on screen are for.
  const [loadedFor, setLoadedFor] = useState("");
  const showing = `${from}|${to}|${doctorFilter}`;
  const load = useCallback(
    async (quiet = false) => {
      const mine = ++latest.current;
      if (!quiet) setLoading(true);
      try {
        const res = await fetchAppointmentsBetween(from, to, doctorFilter || undefined);
        if (mine !== latest.current) return;
        setRows(res.data.map(toCalAppointment));
        setTotal(res.meta.total);
        setLoadedFor(`${from}|${to}|${doctorFilter}`);
        setError("");
      } catch (err) {
        if (mine === latest.current) setError(errorText(err, t("deskCalendar.loadFailed")));
      } finally {
        if (mine === latest.current) setLoading(false);
      }
    },
    [from, to, doctorFilter, t],
  );

  useEffect(() => {
    if (!addressRead) return;
    load();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") load(true);
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [load, addressRead]);

  // After a jump to the other end of a postponement, open that appointment
  // once the day it is on has loaded; if it is not there, say so and stop
  // waiting (it must never pop up later on an unrelated day).
  useEffect(() => {
    if (focusId === null || loadedFor !== showing) return;
    const found = rows.find((r) => r.id === focusId);
    if (found) setSelected(found);
    else toast.info(t("deskCalendar.notOnDay"));
    setFocusId(null);
  }, [rows, focusId, loadedFor, showing, t]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of rows) c[r.status] = (c[r.status] ?? 0) + 1;
    return c;
  }, [rows]);
  const shown = useMemo(() => rows.filter((r) => !hidden.has(r.status)), [rows, hidden]);
  const byDay = useMemo(() => {
    const map = new Map<string, CalAppointment[]>();
    for (const r of shown) map.set(r.date, [...(map.get(r.date) ?? []), r]);
    for (const list of map.values()) list.sort((a, b) => a.start.localeCompare(b.start));
    return map;
  }, [shown]);

  const toggleStatus = (status: string) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });

  const openDay = (key: string) => {
    setAnchor(fromDayKey(key));
    setView("day");
  };

  const jumpTo = (link: MovedLink) => {
    setSelected(null);
    setAnchor(fromDayKey(link.date));
    setView("day");
    // It may be with another doctor: show everyone's day.
    setDoctorFilter("");
    setFocusId(link.id);
  };

  /** After a change: show the day it concerns, or read the shown days again in the background (the dialog closes at once). */
  const afterChange = (showDay?: string) => {
    if (showDay && (showDay < from || showDay > to)) setAnchor(fromDayKey(showDay));
    else void load(true);
  };

  /** A dragged bottom edge: the new length is saved at once, shown before the slow round trip. */
  const resize = async (a: CalAppointment, length: number) => {
    const end = hhmm(toMinutes(a.start) + length);
    setRows((prev) => prev.map((r) => (r.id === a.id ? { ...r, end } : r)));
    try {
      await retimeAppointment(a.id, { appointment_date: a.date, start_time: a.start, duration_minutes: length });
      toast.success(t("deskCalendar.lengthChanged").replace("{name}", a.patientName).replace("{start}", a.start).replace("{end}", end));
    } catch (err) {
      toast.error(errorText(err, t("deskCalendar.lengthFailed")));
    }
    await load(true);
  };

  const addAt = (date: string, time?: string, doctorId?: string) =>
    setAdding({ date, time, doctorId: doctorId ?? (doctorFilter || undefined) });

  const columns: GridColumn[] = useMemo(() => {
    if (view === "week") {
      const today = dayKey(new Date());
      return days.map((d) => {
        const key = dayKey(d);
        return {
          key,
          date: key,
          appointments: byDay.get(key) ?? [],
          label: (
            <button type="button" onClick={() => openDay(key)} className="group mx-auto block rounded-lg px-2 py-0.5 hover:bg-ink-50">
              <span className="block text-xs font-medium text-ink-500">
                {d.toLocaleDateString(language, { weekday: "short" })}
              </span>
              <span
                className={cn(
                  "mx-auto mt-0.5 flex h-8 w-8 items-center justify-center rounded-full text-base font-semibold tabular-nums",
                  key === today ? "bg-brand-600 text-white" : "text-ink-900 group-hover:text-brand-700",
                )}
              >
                {d.getDate()}
              </span>
            </button>
          ),
        };
      });
    }
    // Day: one column per doctor, unless one doctor is chosen.
    const key = dayKey(days[0]);
    const list = byDay.get(key) ?? [];
    const people = new Map<string, string>();
    if (doctorFilter) {
      people.set(doctorFilter, doctors.find((d) => d.id === doctorFilter)?.name ?? list[0]?.doctorName ?? t("appointments.doctor"));
    } else {
      for (const d of doctors) people.set(d.id, d.name);
      for (const a of list) if (!people.has(String(a.doctorId))) people.set(String(a.doctorId), a.doctorName || t("appointments.doctor"));
    }
    if (people.size === 0) {
      return [{ key, date: key, appointments: list, label: <span className="text-sm font-semibold text-ink-800">{t("appointments.allDoctors")}</span> }];
    }
    return [...people].map(([id, name]) => {
      const mine = list.filter((a) => String(a.doctorId) === id);
      return {
        key: `${key}-${id}`,
        date: key,
        doctorId: id,
        appointments: mine,
        label: (
          <span className="block">
            <span className="block truncate text-sm font-semibold text-ink-900">{name}</span>
            <span className="block text-[11px] text-ink-500">
              {mine.length === 1
                ? t("deskCalendar.oneAppointment")
                : t("deskCalendar.nAppointments").replace("{n}", String(mine.length))}
            </span>
          </span>
        ),
      };
    });
    // openDay only sets state; it needs no dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, days, byDay, doctors, doctorFilter, t, language]);

  const hours = useMemo(() => hoursOf(columns.flatMap((c) => c.appointments)), [columns]);

  return (
    <div className="space-y-4">
      {/* Where, when, and which. */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-0.5 rounded-lg border border-ink-200 bg-white p-0.5">
          <button
            type="button"
            onClick={() => setAnchor((a) => stepped(view, a, -1))}
            aria-label={t(STEP_WORD[view].previous)}
            className="rounded-lg p-2 text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
          >
            <FaChevronLeft className="text-xs rtl:rotate-180" />
          </button>
          <button
            type="button"
            onClick={() => setAnchor(new Date())}
            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
          >
            {t("common.today")}
          </button>
          <button
            type="button"
            onClick={() => setAnchor((a) => stepped(view, a, 1))}
            aria-label={t(STEP_WORD[view].next)}
            className="rounded-lg p-2 text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
          >
            <FaChevronRight className="text-xs rtl:rotate-180" />
          </button>
        </div>
        <h2 className="text-lg font-semibold text-ink-900 sm:text-xl">{titleOf(view, anchor)}</h2>
        {loading && <span className="text-xs text-ink-400">{t("common.loading")}</span>}

        <div className="ms-auto flex flex-wrap items-center gap-2">
          {doctors.length > 1 && (
            <select
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              aria-label={t("appointments.doctor")}
              className={cn(inputClass, "h-10 w-auto min-w-44")}
            >
              <option value="">{t("appointments.allDoctors")}</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
          <div role="tablist" aria-label={t("deskCalendar.viewLabel")} className="flex items-center gap-0.5 rounded-lg bg-ink-100 p-0.5">
            {VIEWS.map((v) => (
              <button
                key={v.value}
                type="button"
                role="tab"
                aria-selected={view === v.value}
                onClick={() => setView(v.value)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  view === v.value ? "bg-white text-ink-900 ring-1 ring-ink-200" : "text-ink-500 hover:text-ink-900",
                )}
              >
                {t(v.label)}
              </button>
            ))}
          </div>
          {canAdd && (
            <Button
              onClick={() =>
                setAdding(
                  view === "day" && dayKey(anchor) > dayKey(new Date())
                    ? { date: dayKey(anchor), doctorId: doctorFilter || undefined }
                    : { mode: "upcoming", doctorId: doctorFilter || undefined },
                )
              }
            >
              <FaPlus /> {t("apptAdd.title")}
            </Button>
          )}
        </div>
      </div>

      {/* The legend: every status, how many, and a click hides or shows it. */}
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_ORDER.map((status) => {
          const look = statusLook(status);
          const label = t(`apptStatus.${status}`);
          const off = hidden.has(status);
          return (
            <button
              key={status}
              type="button"
              aria-pressed={!off}
              onClick={() => toggleStatus(status)}
              title={t(off ? "deskCalendar.showStatus" : "deskCalendar.hideStatus").replace("{status}", label.toLowerCase())}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 transition",
                off ? "bg-transparent text-ink-400 ring-ink-200 line-through" : look.chip,
              )}
            >
              <span className={cn("h-2 w-2 rounded-full", off ? "bg-ink-300" : look.dot)} />
              {label}
              <span className="tabular-nums opacity-70">{counts[status] ?? 0}</span>
            </button>
          );
        })}
        {total > rows.length && (
          <span className="text-xs text-honey-800">
            {t("deskCalendar.showingFirst").replace("{shown}", String(rows.length)).replace("{total}", String(total))}
          </span>
        )}
      </div>

      {error && <p className="rounded-xl bg-brick-50 px-4 py-3 text-sm text-brick-700">{error}</p>}

      {view === "month" ? (
        <CalendarMonth
          days={days}
          month={anchor.getMonth()}
          byDay={byDay}
          onOpenDay={openDay}
          onSelect={setSelected}
          onAdd={canAdd ? (day) => addAt(day) : undefined}
          canDrag={canEdit ? (a) => isUpcoming(a.status) : undefined}
          onMove={(appt, to) => setPendingMove({ appt, to })}
        />
      ) : (
        <CalendarTimeGrid
          columns={columns}
          hours={hours}
          onSelect={setSelected}
          onAdd={canAdd ? (date, time, doctorId) => addAt(date, time, doctorId) : undefined}
          canDrag={canEdit ? (a) => isUpcoming(a.status) : undefined}
          onMove={(appt, to) => setPendingMove({ appt, to })}
          onResize={resize}
        />
      )}

      <MoveAppointmentModal
        move={pendingMove}
        doctors={doctors}
        onClose={() => setPendingMove(null)}
        onDone={afterChange}
      />

      <AppointmentDetailsModal
        appointment={selected}
        doctors={doctors}
        onClose={() => setSelected(null)}
        onChanged={afterChange}
        onJump={jumpTo}
      />

      {canAdd && (
        <AddAppointmentModal
          open={!!adding}
          preset={adding ?? undefined}
          onClose={() => setAdding(null)}
          onAdded={async ({ date }) => afterChange(date)}
        />
      )}
    </div>
  );
}
