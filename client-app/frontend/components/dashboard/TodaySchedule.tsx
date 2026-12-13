"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { AppointmentDetailsModal } from "@/components/appointments/AppointmentDetailsModal";
import { loadBookableDoctors, type DoctorOption } from "@/lib/api/appointments";
import { isUpcoming, toMinutes, type CalAppointment, type MovedLink } from "@/lib/appointments/calendar";

/** Each status in its own words, and the one colour that marks it. */
const STATUS_TONE: Record<string, string> = {
  scheduled: "text-honey-800",
  confirmed: "text-ink-600",
  completed: "text-leaf-700",
  postponed: "text-clay-700",
  cancelled: "text-ink-400",
  no_show: "text-brick-700",
};
/** Over for today: drawn quieter than what is still to come. */
const FINISHED = new Set(["completed", "postponed", "cancelled", "no_show"]);
const NOT_HELD = new Set(["cancelled", "postponed"]);

const nowMinutes = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

/**
 * Today's appointments in time order, with who is next. A row opens the
 * appointment's details, where it can be confirmed, marked done or missed,
 * postponed or cancelled (each by permission).
 */
export function TodaySchedule({
  appointments,
  todayKey,
  error,
  canAdd,
  onChanged,
  onRetry,
}: {
  /** null while loading. */
  appointments: CalAppointment[] | null;
  /** YYYY-MM-DD of today, on the browser's calendar. */
  todayKey: string;
  error: boolean;
  canAdd: boolean;
  /** After any change made from the details dialog. */
  onChanged: () => void;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  const h = (key: string) => t(`adminDashboard.home.${key}`);
  const router = useRouter();
  const [selected, setSelected] = useState<CalAppointment | null>(null);
  const [doctors, setDoctors] = useState<DoctorOption[] | null>(null);
  // "Next" moves on by itself as the morning goes.
  const [now, setNow] = useState(nowMinutes);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(nowMinutes()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // The doctors are only needed to move an appointment: read them the first time one is opened.
  useEffect(() => {
    if (!selected || doctors) return;
    loadBookableDoctors()
      .then(setDoctors)
      .catch(() => setDoctors([]));
  }, [selected, doctors]);

  const list = appointments ?? [];
  const heldCount = list.filter((a) => !NOT_HELD.has(a.status)).length;
  const doneCount = list.filter((a) => a.status === "completed").length;
  const toCome = list.filter((a) => isUpcoming(a.status)).length;
  const severalDoctors = new Set(list.map((a) => a.doctorId)).size > 1;

  // The first appointment still on that has not ended: under way now, or next.
  const marker = useMemo(() => {
    const next = list.find((a) => isUpcoming(a.status) && toMinutes(a.end || a.start) > now);
    return next ? { id: next.id, label: toMinutes(next.start) <= now ? h("now") : h("next") } : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, now, t]);

  const statusLabel = (status: string) => {
    const key = `adminDashboard.home.status_${status}`;
    const word = t(key);
    return word === key ? status : word;
  };
  const count = (n: number, one: string, many: string) => (n === 1 ? h(one) : h(many).replace("{n}", n.toLocaleString()));

  const openLinked = (link: MovedLink) => {
    const here = list.find((a) => a.id === link.id);
    if (link.date === todayKey && here) setSelected(here);
    else router.push(`/admin/appointments/calendar?view=day&date=${link.date}`);
  };

  return (
    <section aria-labelledby="dashboard-today" className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <h2 id="dashboard-today" className="font-sans text-base font-semibold tracking-normal text-ink-900">
            {h("today")}
          </h2>
          {appointments && appointments.length > 0 && (
            <p className="mt-0.5 text-[13px] text-ink-500">
              {count(heldCount, "oneAppointment", "nAppointments")} · {h("nDone").replace("{n}", doneCount.toLocaleString())} ·{" "}
              {h("nToCome").replace("{n}", toCome.toLocaleString())}
            </p>
          )}
        </div>
        <Link href="/admin/appointments/calendar" className="text-[13px] font-medium text-brand-700 hover:underline">
          {h("openCalendar")}
        </Link>
      </div>

      <div className="mt-3">
        {error ? (
          <div className="rounded-lg border border-ink-200 px-4 py-6 text-sm">
            <p className="text-ink-700">{h("todayFailed")}</p>
            <button type="button" onClick={onRetry} className="mt-2 font-medium text-brand-700 hover:underline">
              {h("tryAgain")}
            </button>
          </div>
        ) : appointments === null ? (
          <div className="divide-y divide-ink-100 rounded-lg border border-ink-200" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-3">
                <span className="h-4 w-12 rounded bg-ink-100" />
                <span className="h-4 w-40 rounded bg-ink-100" />
              </div>
            ))}
          </div>
        ) : appointments.length === 0 ? (
          <div className="rounded-lg border border-ink-200 px-4 py-6 text-sm">
            <p className="text-ink-700">{h("noAppointmentsToday")}</p>
            {canAdd && (
              <Link href="/admin/appointments?new=1" className="mt-2 inline-block font-medium text-brand-700 hover:underline">
                {h("addAppointment")}
              </Link>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-ink-100 overflow-hidden rounded-lg border border-ink-200 bg-white">
            {appointments.map((a) => {
              const finished = FINISHED.has(a.status);
              const isMarked = marker?.id === a.id;
              const detail = [a.reason, severalDoctors ? a.doctorName : ""].filter(Boolean).join(" · ");
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(a)}
                    className="grid w-full grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-start hover:bg-ink-50 focus-visible:bg-ink-50"
                  >
                    <span className={cn("text-sm font-medium tabular-nums", finished ? "text-ink-400" : "text-ink-900")}>{a.start}</span>
                    <span className="min-w-0">
                      <span className="flex items-baseline gap-2">
                        <span className={cn("truncate text-sm font-medium", finished ? "text-ink-500" : "text-ink-900", a.status === "cancelled" && "line-through")}>
                          {a.patientName}
                        </span>
                        {isMarked && <span className="shrink-0 text-xs font-medium text-brand-700">{marker?.label}</span>}
                      </span>
                      {detail && <span className="block truncate text-[13px] text-ink-500">{detail}</span>}
                    </span>
                    <span className={cn("text-[13px]", STATUS_TONE[a.status] ?? "text-ink-600")}>{statusLabel(a.status)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <AppointmentDetailsModal
        appointment={selected}
        doctors={doctors ?? []}
        onClose={() => setSelected(null)}
        onChanged={() => {
          setSelected(null);
          onChanged();
        }}
        onJump={openLinked}
      />
    </section>
  );
}
