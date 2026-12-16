"use client";

import { useState } from "react";
import { FaPlus } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { dayKey, statusLook, toMinutes, type CalAppointment } from "@/lib/appointments/calendar";
import type { MoveTarget } from "@/components/appointments/CalendarTimeGrid";

/** How many appointments a day cell lists before "+N more". */
const SHOWN_PER_DAY = 4;

/**
 * Six weeks around the month. Each day lists its first appointments, by
 * time, coloured by status; "+N more" or the day number opens that day. An
 * upcoming appointment can be dragged to another day (same time and length),
 * never onto a day already past. On a phone a day shows only coloured dots.
 */
export function CalendarMonth({
  days,
  month,
  byDay,
  onOpenDay,
  onSelect,
  onAdd,
  canDrag,
  onMove,
}: {
  days: Date[];
  /** The month being shown (0-11); days outside it are muted. */
  month: number;
  byDay: Map<string, CalAppointment[]>;
  onOpenDay: (day: string) => void;
  onSelect: (appointment: CalAppointment) => void;
  /** Present when the user may add appointments. */
  onAdd?: (day: string) => void;
  /** Which appointments may be dragged to another day; none when left out. */
  canDrag?: (appointment: CalAppointment) => boolean;
  onMove?: (appointment: CalAppointment, to: MoveTarget) => void;
}) {
  const { t, language } = useTranslation();
  const today = dayKey(new Date());
  const weekdays = days.slice(0, 7).map((d) => d.toLocaleDateString(language, { weekday: "short" }));
  const countWords = (n: number) =>
    n === 1 ? t("deskCalendar.oneAppointment") : t("deskCalendar.nAppointments").replace("{n}", String(n));
  const [dragged, setDragged] = useState<CalAppointment | null>(null);
  const [dropDay, setDropDay] = useState<string | null>(null);

  const drop = (day: string) => {
    const appt = dragged;
    setDragged(null);
    setDropDay(null);
    if (!appt || !onMove || day === appt.date || day < today) return;
    onMove(appt, { date: day, start: appt.start, length: toMinutes(appt.end) - toMinutes(appt.start) });
  };

  return (
    <div className="overflow-hidden rounded-lg border border-ink-200 bg-white">
      <div className="grid grid-cols-7 border-b border-ink-100 bg-ink-50/60">
        {weekdays.map((w) => (
          <div key={w} className="px-2 py-2 text-center text-xs font-medium text-ink-500">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((d, i) => {
          const key = dayKey(d);
          const list = byDay.get(key) ?? [];
          const outside = d.getMonth() !== month;
          const isToday = key === today;
          const weekend = d.getDay() === 0;
          const droppable = !!dragged && key >= today && key !== dragged.date;
          return (
            <div
              key={key}
              role="button"
              tabIndex={0}
              aria-label={`${d.toLocaleDateString(language, { weekday: "long", day: "numeric", month: "long" })}: ${countWords(list.length)}`}
              onClick={() => onOpenDay(key)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenDay(key);
                }
              }}
              onDragOver={(e) => {
                // A past day is not a drop target: the browser shows "no".
                if (!droppable) return;
                e.preventDefault();
                setDropDay(key);
              }}
              onDragLeave={() => setDropDay((day) => (day === key ? null : day))}
              onDrop={(e) => {
                e.preventDefault();
                drop(key);
              }}
              className={cn(
                "group relative min-h-[96px] cursor-pointer border-ink-100 p-1.5 transition-colors hover:bg-brand-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-400 sm:min-h-[128px]",
                i % 7 !== 0 && "border-s",
                i >= 7 && "border-t",
                (outside || weekend) && "bg-ink-50/50",
                dropDay === key && "bg-brand-50 ring-2 ring-inset ring-brand-400",
                dragged && key < today && "opacity-50",
              )}
            >
              <div className="mb-1 flex items-center justify-between">
                <span
                  className={cn(
                    "inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-sm tabular-nums",
                    isToday ? "bg-brand-600 font-semibold text-white" : outside ? "text-ink-400" : "font-semibold text-ink-800",
                  )}
                >
                  {d.getDate()}
                </span>
                {onAdd && (
                  <button
                    type="button"
                    aria-label={t("deskCalendar.addOnDay")}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAdd(key);
                    }}
                    className="hidden h-6 w-6 items-center justify-center rounded-md text-ink-400 hover:bg-brand-100 hover:text-brand-700 group-hover:flex focus-visible:flex"
                  >
                    <FaPlus className="text-[10px]" />
                  </button>
                )}
              </div>

              {/* Phone: one dot per appointment. */}
              <div className="flex flex-wrap gap-1 sm:hidden">
                {list.slice(0, 8).map((a) => (
                  <span key={a.id} className={cn("h-1.5 w-1.5 rounded-full", statusLook(a.status).dot)} />
                ))}
              </div>

              <ul className="hidden space-y-0.5 sm:block">
                {list.slice(0, SHOWN_PER_DAY).map((a) => {
                  const look = statusLook(a.status);
                  const draggable = !!onMove && !!canDrag?.(a);
                  return (
                    <li key={a.id}>
                      <button
                        type="button"
                        draggable={draggable}
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", String(a.id));
                          e.dataTransfer.effectAllowed = "move";
                          setDragged(a);
                        }}
                        onDragEnd={() => {
                          setDragged(null);
                          setDropDay(null);
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(a);
                        }}
                        title={`${a.start}–${a.end} ${a.patientName} · ${t(`apptStatus.${a.status}`)}${draggable ? ` · ${t("deskCalendar.dragToDay")}` : ""}`}
                        className={cn(
                          "flex w-full items-center gap-1.5 rounded-md px-1.5 py-0.5 text-start text-[11.5px] leading-tight hover:brightness-95",
                          look.block,
                          draggable && "cursor-grab active:cursor-grabbing",
                          dragged?.id === a.id && "opacity-40",
                        )}
                      >
                        <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", look.dot)} />
                        <span className="shrink-0 tabular-nums opacity-80">{a.start}</span>
                        <span className="truncate font-medium">{a.patientName}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {list.length > SHOWN_PER_DAY && (
                <span className="mt-0.5 hidden px-1.5 text-[11px] font-semibold text-brand-700 sm:block">
                  {t("deskCalendar.moreCount").replace("{n}", String(list.length - SHOWN_PER_DAY))}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
