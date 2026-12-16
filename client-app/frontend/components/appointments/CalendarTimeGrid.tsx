"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { dayKey, hhmm, layoutColumn, statusLook, toMinutes, type CalAppointment } from "@/lib/appointments/calendar";

/** Height of one hour, in pixels: tall enough to read a 15-minute appointment. */
const HOUR_PX = 64;
const PX_PER_MINUTE = HOUR_PX / 60;
/** What a click on an empty part of the grid picks. */
const PICK_MINUTES = 30;
/** What dragging moves or stretches by. */
const DRAG_STEP = 15;
/** Width of the hours down the side. */
const HOURS_COLUMN_PX = 56;
/** A press that moves less than this is a click, not a drag. */
const DRAG_THRESHOLD_PX = 4;
/** Holding a dragged appointment this close to the grid's top or bottom edge scrolls it. */
const EDGE_PX = 48;
/** The fastest that edge scroll goes, in pixels a frame. */
const EDGE_SPEED_PX = 14;

export interface GridColumn {
  key: string;
  /** YYYY-MM-DD */
  date: string;
  label: ReactNode;
  /** In the day view, the doctor this column is. */
  doctorId?: string;
  appointments: CalAppointment[];
}

/** Where a dragged appointment would land. */
export interface MoveTarget {
  date: string;
  /** HH:MM */
  start: string;
  /** Minutes. */
  length: number;
  /** The doctor of the column it was dropped in (day view). */
  doctorId?: string;
}

interface Drag {
  appt: CalAppointment;
  mode: "move" | "resize";
  fromColumn: number;
  x0: number;
  y0: number;
  /**
   * Where the hours stood when the drag began (the grid's scroll, and its top
   * on screen): the wheel moves them under a still pointer, whether it scrolls
   * the grid or the page around it.
   */
  scroll0: number;
  top0: number;
  moved: boolean;
  column: number;
  start: number;
  end: number;
}

/** The minute of the day now, moving once a minute. */
function useNowMinutes(): number {
  const read = () => new Date().getHours() * 60 + new Date().getMinutes();
  const [now, setNow] = useState(read);
  useEffect(() => {
    const id = setInterval(() => setNow(read()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);
const snap = (minutes: number) => Math.round(minutes / DRAG_STEP) * DRAG_STEP;

/**
 * Hours down the side, one column per day (week) or per doctor (day).
 * Appointments sit at their time, coloured by status, side by side where they
 * overlap; a click on an empty half hour offers to add one there. An upcoming
 * appointment can be dragged to another time or column, or stretched from its
 * bottom edge, in steps of 15 minutes; a mouse or pen drags, a finger scrolls.
 * The grid scrolls inside itself so the column headings stay in view.
 */
export function CalendarTimeGrid({
  columns,
  hours,
  onSelect,
  onAdd,
  canDrag,
  onMove,
  onResize,
}: {
  columns: GridColumn[];
  hours: { first: number; last: number };
  onSelect: (appointment: CalAppointment) => void;
  /** Present when the user may add appointments. */
  onAdd?: (date: string, time: string, doctorId?: string) => void;
  /** Which appointments may be dragged; none when left out. */
  canDrag?: (appointment: CalAppointment) => boolean;
  onMove?: (appointment: CalAppointment, to: MoveTarget) => void;
  onResize?: (appointment: CalAppointment, length: number) => void;
}) {
  const { t } = useTranslation();
  const now = useNowMinutes();
  const today = dayKey(new Date());
  const hourCount = hours.last - hours.first;
  const height = hourCount * HOUR_PX;
  const halfHours = Array.from({ length: hourCount * 2 }, (_, i) => hours.first * 60 + i * PICK_MINUTES);
  const columnWidth = columns.length > 3 ? 120 : 180;
  const template = `${HOURS_COLUMN_PX}px repeat(${columns.length}, minmax(${columnWidth}px, 1fr))`;

  const dragRef = useRef<Drag | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  /** The grid's own scroll box, and where the pointer was last seen during a drag. */
  const scrollRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  // The click that ends a drag must not also open the appointment.
  const swallowClick = useRef(false);

  const setDragState = (next: Drag | null) => {
    dragRef.current = next;
    setDrag(next);
  };

  const isPast = (date: string, start: number) => date < today || (date === today && start <= now);

  const begin = (e: ReactPointerEvent, appt: CalAppointment, column: number, mode: Drag["mode"]) => {
    if (e.button !== 0 || e.pointerType === "touch" || !canDrag?.(appt)) return;
    if (mode === "move" ? !onMove : !onResize) return;
    e.stopPropagation();
    setDragState({
      appt,
      mode,
      fromColumn: column,
      x0: e.clientX,
      y0: e.clientY,
      scroll0: scrollRef.current?.scrollTop ?? 0,
      top0: scrollRef.current?.getBoundingClientRect().top ?? 0,
      moved: false,
      column,
      start: toMinutes(appt.start),
      end: toMinutes(appt.end),
    });
  };

  // While a drag is on, follow the pointer anywhere on the page, and the
  // grid's scroll: the wheel (or the edge scroll below) moves the hours under
  // a still pointer, and the drop must follow what is under it.
  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const box = scrollRef.current;
    let frame = 0;
    const update = (x: number, y: number) => {
      const d = dragRef.current;
      if (!d) return;
      // How far the hours under the pointer moved: the pointer itself, plus
      // the grid's scroll, less the grid's own move on screen (page scroll).
      const scrolled = (box?.scrollTop ?? 0) - d.scroll0;
      const shifted = (box?.getBoundingClientRect().top ?? 0) - d.top0;
      const dx = x - d.x0;
      const dy = y - d.y0 + scrolled - shifted;
      if (!d.moved && Math.abs(dx) < DRAG_THRESHOLD_PX && Math.abs(dy) < DRAG_THRESHOLD_PX) return;
      const from = toMinutes(d.appt.start);
      const to = toMinutes(d.appt.end);
      const shift = dy / PX_PER_MINUTE;
      if (d.mode === "resize") {
        const end = clamp(snap(to + shift), from + DRAG_STEP, Math.min(hours.last * 60, 24 * 60));
        setDragState({ ...d, moved: true, end });
        return;
      }
      const length = to - from;
      const start = clamp(snap(from + shift), hours.first * 60, hours.last * 60 - length);
      // The column under the pointer, asked of the page rather than worked out
      // from widths, so right-to-left (Arabic) and scrolling need no maths.
      const over = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-grid-column]");
      const column = over ? Number(over.dataset.gridColumn) : d.column;
      setDragState({ ...d, moved: true, column, start, end: start + length });
    };
    // Near the top or bottom edge the grid scrolls by itself, faster the closer.
    const edgeScroll = () => {
      frame = 0;
      const p = pointerRef.current;
      if (!box || !p || !dragRef.current?.moved) return;
      const rect = box.getBoundingClientRect();
      const fromTop = p.y - rect.top;
      const fromBottom = rect.bottom - p.y;
      const speed =
        fromTop < EDGE_PX ? -EDGE_SPEED_PX * (1 - Math.max(0, fromTop) / EDGE_PX)
        : fromBottom < EDGE_PX ? EDGE_SPEED_PX * (1 - Math.max(0, fromBottom) / EDGE_PX)
        : 0;
      if (!speed) return;
      const before = box.scrollTop;
      box.scrollTop += speed;
      if (box.scrollTop === before) return; // at the end already
      update(p.x, p.y);
      frame = requestAnimationFrame(edgeScroll);
    };
    const follow = (e: PointerEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY };
      update(e.clientX, e.clientY);
      if (!frame) frame = requestAnimationFrame(edgeScroll);
    };
    const scrolled = () => {
      const p = pointerRef.current;
      if (p) update(p.x, p.y);
    };
    const drop = () => {
      const d = dragRef.current;
      setDragState(null);
      if (!d || !d.moved) return;
      swallowClick.current = true;
      window.setTimeout(() => (swallowClick.current = false), 0);
      const target = columns[d.column];
      const unchanged =
        d.start === toMinutes(d.appt.start) && d.end === toMinutes(d.appt.end) && d.column === d.fromColumn;
      if (unchanged || !target) return;
      if (d.mode === "resize") {
        onResize?.(d.appt, d.end - d.start);
        return;
      }
      // An upcoming appointment cannot be put in the past; the ghost said so in red.
      if (isPast(target.date, d.start)) return;
      onMove?.(d.appt, { date: target.date, start: hhmm(d.start), length: d.end - d.start, doctorId: target.doctorId });
    };
    const cancel = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDragState(null);
    };
    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerup", drop);
    window.addEventListener("keydown", cancel);
    // Scroll events do not bubble: caught on the way down, from the grid or any box around it.
    window.addEventListener("scroll", scrolled, { capture: true, passive: true });
    return () => {
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("keydown", cancel);
      window.removeEventListener("scroll", scrolled, { capture: true });
      if (frame) cancelAnimationFrame(frame);
      pointerRef.current = null;
    };
    // The handlers read the drag through its ref; they only need to be set up once per drag.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragging]);

  return (
    <div
      ref={scrollRef}
      className={cn(
        "max-h-[calc(100vh-17rem)] min-h-[420px] overflow-auto rounded-lg border border-ink-200 bg-white",
        drag?.moved && "cursor-grabbing select-none",
      )}
    >
      <div style={{ minWidth: HOURS_COLUMN_PX + columns.length * columnWidth }}>
        {/* Headings stay put while the hours scroll. */}
        <div
          className="sticky top-0 z-40 grid border-b border-ink-200 bg-white"
          style={{ gridTemplateColumns: template }}
        >
          <div />
          {columns.map((c) => (
            <div
              key={c.key}
              className={cn("border-s border-ink-100 px-2 py-2 text-center", c.date === today && !c.doctorId && "bg-brand-50/60")}
            >
              {c.label}
            </div>
          ))}
        </div>

        <div className="grid" style={{ gridTemplateColumns: template }}>
          {/* The hours. */}
          <div className="relative" style={{ height }}>
            {Array.from({ length: hourCount }, (_, i) => (
              <div
                key={i}
                className="absolute end-2 -translate-y-1/2 text-[11px] tabular-nums text-ink-400"
                style={{ top: i * HOUR_PX }}
              >
                {i === 0 ? "" : hhmm((hours.first + i) * 60)}
              </div>
            ))}
          </div>

          {columns.map((c, columnIndex) => (
            <div key={c.key} data-grid-column={columnIndex} className="relative border-s border-ink-100" style={{ height }}>
              {/* Hour and half-hour lines. */}
              {Array.from({ length: hourCount }, (_, i) => (
                <div key={i} className="pointer-events-none absolute inset-x-0 border-t border-ink-100" style={{ top: i * HOUR_PX }}>
                  <div className="absolute inset-x-0 border-t border-dashed border-ink-100/70" style={{ top: HOUR_PX / 2 }} />
                </div>
              ))}

              {/* Empty half hours: a click adds an appointment there. */}
              {onAdd &&
                !drag?.moved &&
                halfHours.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-label={t("deskCalendar.addAt").replace("{time}", hhmm(m))}
                    onClick={() => onAdd(c.date, hhmm(m), c.doctorId)}
                    className="group absolute inset-x-0 z-0 flex items-start px-1.5 pt-0.5 text-[10.5px] text-transparent hover:bg-brand-50/70 hover:text-brand-700 focus-visible:bg-brand-50 focus-visible:text-brand-700 focus-visible:outline-none"
                    style={{ top: (m - hours.first * 60) * PX_PER_MINUTE, height: HOUR_PX / 2 }}
                  >
                    + {hhmm(m)}
                  </button>
                ))}

              {layoutColumn(c.appointments).map(({ appt, lane, lanes }) => {
                const start = toMinutes(appt.start);
                const end = Math.max(toMinutes(appt.end), start + 15);
                const top = (start - hours.first * 60) * PX_PER_MINUTE;
                const blockHeight = Math.max(22, (end - start) * PX_PER_MINUTE - 2);
                const look = statusLook(appt.status);
                const roomy = blockHeight >= 44;
                const draggable = !!canDrag?.(appt) && !!onMove;
                const beingDragged = drag?.moved && drag.appt.id === appt.id;
                return (
                  <button
                    key={appt.id}
                    type="button"
                    onClick={() => {
                      if (swallowClick.current) return;
                      onSelect(appt);
                    }}
                    onPointerDown={(e) => begin(e, appt, columnIndex, "move")}
                    title={`${appt.start}–${appt.end} ${appt.patientName} · ${t(`apptStatus.${appt.status}`)}${appt.doctorName ? ` · ${appt.doctorName}` : ""}${draggable ? ` · ${t("deskCalendar.dragHint")}` : ""}`}
                    className={cn(
                      "absolute z-10 flex flex-col justify-start overflow-hidden rounded-e-md rounded-s-[3px] border-s-[3px] px-1.5 py-1 text-start text-[11.5px] leading-tight transition hover:z-20 hover:brightness-95 focus-visible:z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400",
                      look.block,
                      draggable && "cursor-grab",
                      beingDragged && "opacity-40",
                    )}
                    style={{
                      top,
                      height: blockHeight,
                      insetInlineStart: `calc(${(lane / lanes) * 100}% + 2px)`,
                      width: `calc(${100 / lanes}% - 4px)`,
                    }}
                  >
                    {roomy ? (
                      <>
                        <span className="block tabular-nums opacity-80">
                          {appt.start}–{appt.end}
                        </span>
                        <span className="block truncate font-semibold">{appt.patientName}</span>
                        {blockHeight >= 64 && (appt.reason || appt.doctorName) && (
                          <span className="block truncate opacity-75">{appt.reason || appt.doctorName}</span>
                        )}
                      </>
                    ) : (
                      <span className="block truncate">
                        <span className="tabular-nums opacity-80">{appt.start}</span>{" "}
                        <span className="font-semibold">{appt.patientName}</span>
                      </span>
                    )}
                    {draggable && onResize && (
                      <span
                        aria-hidden
                        onPointerDown={(e) => begin(e, appt, columnIndex, "resize")}
                        className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize hover:bg-current/10"
                      />
                    )}
                  </button>
                );
              })}

              {/* Where the dragged appointment would land. */}
              {drag?.moved && drag.column === columnIndex && (() => {
                const past = drag.mode === "move" && isPast(c.date, drag.start);
                return (
                  <div
                    className={cn(
                      "pointer-events-none absolute inset-x-0.5 z-30 rounded-md border-2 border-dashed px-1.5 py-1 text-[11.5px] leading-tight shadow-lg",
                      past ? "border-brick-500 bg-brick-50/90 text-brick-800" : "border-brand-500 bg-brand-50/90 text-brand-900",
                    )}
                    style={{
                      top: (drag.start - hours.first * 60) * PX_PER_MINUTE,
                      height: Math.max(22, (drag.end - drag.start) * PX_PER_MINUTE - 2),
                    }}
                  >
                    <span className="block font-semibold tabular-nums">
                      {hhmm(drag.start)}–{hhmm(drag.end)}
                    </span>
                    <span className="block truncate">{past ? t("deskCalendar.notInPast") : drag.appt.patientName}</span>
                  </div>
                );
              })()}

              {/* Now. */}
              {c.date === today && now >= hours.first * 60 && now <= hours.last * 60 && (
                <div
                  className="pointer-events-none absolute inset-x-0 z-30 border-t-2 border-brick-500"
                  style={{ top: (now - hours.first * 60) * PX_PER_MINUTE }}
                >
                  <span className="absolute -start-1 -top-[5px] h-2 w-2 rounded-full bg-brick-500" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
