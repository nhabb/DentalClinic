/*
 * The rooms board without React: where a patient is, for how long, and the
 * day's figures. Times are instants from the API, shown on this browser's clock.
 */
import type { BoardVisit, VisitStep } from "@/lib/api/floor";

/** After this long a card turns amber: waiting too long, or long in a room. */
export const WAIT_WARN_MINUTES = 15;
export const ROOM_WARN_MINUTES = 30;

export const isOpenVisit = (v: BoardVisit) => v.status === "waiting" || v.status === "in_room";

/** Where the patient is now: the open step. */
export const currentStep = (v: BoardVisit): VisitStep | undefined => v.steps.find((s) => s.ended_at === null);

/** Whole minutes from one instant to another (or now). */
export function minutesBetween(from: string, to?: string | null, now = Date.now()): number {
  const end = to ? new Date(to).getTime() : now;
  return Math.max(0, Math.round((end - new Date(from).getTime()) / 60000));
}

/** "8 min", "1 h 05". */
export function durationWords(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}

/** "10:15" on this browser's clock. */
export const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", hour12: false });

/** Minutes from check-in to the first room, for a visit that reached one. */
export function waitBeforeFirstRoom(v: BoardVisit): number | null {
  const firstRoom = v.steps.find((s) => s.room_id !== null);
  return firstRoom ? minutesBetween(v.checked_in_at, firstRoom.started_at) : null;
}

/** Today's figures for the board's strip. */
export function dayFigures(visits: BoardVisit[], now = Date.now()) {
  const waits = visits.map(waitBeforeFirstRoom).filter((m): m is number => m !== null);
  const done = visits.filter((v) => v.status === "done");
  const stays = done.map((v) => minutesBetween(v.checked_in_at, v.finished_at, now));
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  return {
    waiting: visits.filter((v) => v.status === "waiting").length,
    inRooms: visits.filter((v) => v.status === "in_room").length,
    done: done.length,
    averageWait: avg(waits),
    averageStay: avg(stays),
  };
}

/**
 * Who was last in a room today, so moving someone there suggests the same
 * dentist and assistant: the latest step in that room of any visit.
 */
export function lastStaffIn(roomId: string, visits: BoardVisit[]): { doctorId: string | null; assistantId: string | null } {
  let latest: VisitStep | undefined;
  for (const v of visits) {
    for (const s of v.steps) {
      if (s.room_id === roomId && (!latest || s.started_at > latest.started_at)) latest = s;
    }
  }
  return { doctorId: latest?.doctor_id ?? null, assistantId: latest?.assistant_id ?? null };
}
