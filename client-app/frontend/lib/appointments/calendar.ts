/*
 * The appointments calendar without React: what an appointment looks like on
 * it, the colour of each status, the days a view shows, and how overlapping
 * appointments share a column.
 */
import { slotHHMM } from "@/lib/appointments/reschedule";

export type CalendarView = "month" | "week" | "day";

export interface MovedLink {
  id: number;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM */
  start: string;
}

export interface CalAppointment {
  id: number;
  patientId: number;
  patientName: string;
  patientPhone: string;
  doctorId: number;
  doctorName: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM */
  start: string;
  end: string;
  status: string;
  reason: string;
  notes: string;
  /** Where a postponed appointment went. */
  movedTo: MovedLink | null;
  /** Where an appointment that was moved here came from. */
  movedFrom: MovedLink | null;
}

/** The order statuses are listed in, from waiting to over. */
export const STATUS_ORDER = ["scheduled", "confirmed", "completed", "postponed", "cancelled", "no_show"] as const;

interface StatusLook {
  label: string;
  /** The small round marker. */
  dot: string;
  /** A filter chip or a badge. */
  chip: string;
  /** An appointment drawn on the grid: tint, edge and text. */
  block: string;
}

/** Colours come from the theme's scales, so they follow dark mode and the accent. */
const STATUS_LOOK: Record<string, StatusLook> = {
  scheduled: {
    label: "To confirm",
    dot: "bg-honey-500",
    chip: "bg-honey-50 text-honey-800 ring-honey-200",
    block: "bg-honey-50 border-honey-500 text-honey-900",
  },
  confirmed: {
    label: "Confirmed",
    dot: "bg-brand-500",
    chip: "bg-brand-50 text-brand-700 ring-brand-200",
    block: "bg-brand-50 border-brand-500 text-brand-900",
  },
  completed: {
    label: "Done",
    dot: "bg-leaf-500",
    chip: "bg-leaf-50 text-leaf-800 ring-leaf-200",
    block: "bg-leaf-50 border-leaf-500 text-leaf-900",
  },
  postponed: {
    label: "Postponed",
    dot: "bg-clay-500",
    chip: "bg-clay-50 text-clay-800 ring-clay-200",
    block: "bg-clay-50 border-clay-400 text-clay-800 border-dashed",
  },
  cancelled: {
    label: "Cancelled",
    dot: "bg-ink-400",
    chip: "bg-ink-100 text-ink-600 ring-ink-200",
    block: "bg-ink-50 border-ink-300 text-ink-500 line-through",
  },
  no_show: {
    label: "No-show",
    dot: "bg-brick-500",
    chip: "bg-brick-50 text-brick-800 ring-brick-200",
    block: "bg-brick-50 border-brick-500 text-brick-800",
  },
};

export function statusLook(status: string): StatusLook {
  return (
    STATUS_LOOK[status] ?? {
      label: status,
      dot: "bg-ink-400",
      chip: "bg-ink-100 text-ink-600 ring-ink-200",
      block: "bg-ink-50 border-ink-300 text-ink-700",
    }
  );
}

/** Only these can still be confirmed, done, missed, moved or cancelled. */
export const isUpcoming = (status: string) => status === "scheduled" || status === "confirmed";

// ── Times ──────────────────────────────────────────────────────────────────

export const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const pad = (n: number) => String(n).padStart(2, "0");
export const hhmm = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

// ── Days (the browser's calendar, never UTC) ───────────────────────────────

export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function fromDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}

/** The Monday of the week that holds this day. */
export const startOfWeek = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

/** The days a view shows: one, a week from Monday, or six full weeks around a month. */
export function daysOf(view: CalendarView, anchor: Date): Date[] {
  if (view === "day") return [addDays(anchor, 0)];
  const first = view === "week" ? startOfWeek(anchor) : startOfWeek(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  return Array.from({ length: view === "week" ? 7 : 42 }, (_, i) => addDays(first, i));
}

/** The next or previous day, week or month. */
export function stepped(view: CalendarView, anchor: Date, by: 1 | -1): Date {
  if (view === "day") return addDays(anchor, by);
  if (view === "week") return addDays(anchor, 7 * by);
  return new Date(anchor.getFullYear(), anchor.getMonth() + by, 1);
}

/** "December 2026", "7 – 13 Dec 2026" or "Friday 11 December 2026". */
export function titleOf(view: CalendarView, anchor: Date): string {
  if (view === "month") return anchor.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  if (view === "day") {
    return anchor.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  const days = daysOf("week", anchor);
  const first = days[0];
  const last = days[6];
  const sameMonth = first.getMonth() === last.getMonth();
  const from = first.toLocaleDateString(undefined, sameMonth ? { day: "numeric" } : { day: "numeric", month: "short" });
  const to = last.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  return `${from} – ${to}`;
}

// ── Reading the API ────────────────────────────────────────────────────────

interface ApiLink {
  id: string | number;
  appointment_date: string;
  start_time: string;
}

const linkOf = (l: ApiLink | null | undefined): MovedLink | null =>
  l ? { id: Number(l.id), date: String(l.appointment_date).slice(0, 10), start: slotHHMM(l.start_time) } : null;

/** An end time at or before its start (00:00 for an appointment that ran to midnight) is the end of the day. */
const endOfDay = (start: string, end: string) => (end === "00:00" && start !== "00:00" ? "24:00" : end);

/** One row of GET /api/appointments as the calendar draws it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toCalAppointment(a: any): CalAppointment {
  const patient = a.patient_profiles?.users;
  const doctor = a.users_appointments_doctor_idTousers;
  return {
    id: Number(a.id),
    patientId: Number(a.patient_id),
    patientName: patient ? `${patient.first_name} ${patient.last_name}`.trim() : `Patient #${a.patient_id}`,
    patientPhone: patient?.phone ?? "",
    doctorId: Number(a.doctor_id),
    doctorName: doctor ? `Dr. ${doctor.first_name} ${doctor.last_name}`.trim() : "",
    date: String(a.appointment_date).slice(0, 10),
    start: slotHHMM(a.start_time),
    // An appointment saved as ending at midnight comes back as 00:00: read it as 24:00.
    end: endOfDay(slotHHMM(a.start_time), slotHHMM(a.end_time)),
    status: a.status,
    reason: a.reason ?? "",
    notes: a.notes ?? "",
    movedTo: linkOf(a.postponed_to),
    movedFrom: linkOf(a.postponed_from?.[0]),
  };
}

// ── Drawing a day ──────────────────────────────────────────────────────────

/** The hours a time grid shows: 8 to 20, stretched to fit every appointment. */
export function hoursOf(appointments: CalAppointment[]): { first: number; last: number } {
  let first = 8;
  let last = 20;
  for (const a of appointments) {
    first = Math.min(first, Math.floor(toMinutes(a.start) / 60));
    last = Math.max(last, Math.ceil(toMinutes(a.end) / 60));
  }
  return { first, last: Math.min(24, last) };
}

export interface Placed {
  appt: CalAppointment;
  /** Which of the side-by-side lanes it sits in. */
  lane: number;
  /** How many lanes its overlapping group needs. */
  lanes: number;
}

/**
 * Lays out one column: appointments that overlap sit side by side, each in
 * the first lane free at its start, and every appointment of an overlapping
 * group gets that group's lane count so their widths match.
 */
export function layoutColumn(appointments: CalAppointment[]): Placed[] {
  const sorted = [...appointments].sort(
    (a, b) => toMinutes(a.start) - toMinutes(b.start) || toMinutes(b.end) - toMinutes(a.end),
  );
  const placed: Placed[] = [];
  let group: Placed[] = [];
  let laneEnds: number[] = [];
  let groupEnd = -1;
  const closeGroup = () => {
    for (const p of group) p.lanes = laneEnds.length;
    placed.push(...group);
    group = [];
    laneEnds = [];
    groupEnd = -1;
  };
  for (const appt of sorted) {
    const start = toMinutes(appt.start);
    // A zero-length appointment still needs room to be clicked.
    const end = Math.max(toMinutes(appt.end), start + 15);
    if (group.length && start >= groupEnd) closeGroup();
    let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else {
      laneEnds[lane] = end;
    }
    group.push({ appt, lane, lanes: 0 });
    groupEnd = Math.max(groupEnd, end);
  }
  closeGroup();
  return placed;
}
