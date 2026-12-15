"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  FaArrowRight,
  FaBan,
  FaCalendarAlt,
  FaCheck,
  FaCheckDouble,
  FaClock,
  FaFolderOpen,
  FaPhone,
  FaExchangeAlt,
  FaRedo,
  FaUserMd,
  FaUserSlash,
} from "react-icons/fa";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { FormField, inputClass } from "@/components/ui/FormField";
import { TimeRangeFields, lengthProblem, lengthWords } from "@/components/appointments/TimeRangeFields";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import { usePermissions } from "@/lib/permissions";
import {
  cancelAppointment,
  completeAppointment,
  confirmAppointment,
  changeAppointmentDoctor,
  changeAppointmentStatus,
  markNoShow,
  SETTABLE_STATUSES,
  type SettableStatus,
  postponeAppointment,
  retimeAppointment,
  type DoctorOption,
} from "@/lib/api/appointments";
import {
  dayKey,
  fromDayKey,
  isUpcoming,
  statusLook,
  toMinutes,
  type CalAppointment,
  type MovedLink,
} from "@/lib/appointments/calendar";

type Panel = "none" | "move" | "cancel" | "status" | "doctor";

const longDay = (key: string) =>
  fromDayKey(key).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const shortDay = (key: string) =>
  fromDayKey(key).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

/**
 * One appointment, and what can still happen to it. An upcoming one can be
 * confirmed (a patient's online request), marked done or missed, moved to
 * another time (it stays on the calendar as postponed, pointing at the new
 * one) or cancelled. Each act asks for the permission the API asks for.
 */
export function AppointmentDetailsModal({
  appointment,
  doctors,
  onClose,
  onChanged,
  onJump,
}: {
  appointment: CalAppointment | null;
  doctors: DoctorOption[];
  onClose: () => void;
  /** After any change: reload, and show the day it now concerns. */
  onChanged: (showDay?: string) => Promise<void> | void;
  /** Open the other end of a postponement. */
  onJump: (link: MovedLink) => void;
}) {
  const { can } = usePermissions();
  const [panel, setPanel] = useState<Panel>("none");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [newLength, setNewLength] = useState(30);
  const [newDoctor, setNewDoctor] = useState("");
  const [why, setWhy] = useState("");
  // Kept apart: a cancel reason must not become a postpone reason (and their limits differ).
  const [cancelWhy, setCancelWhy] = useState("");
  /** "Change status": the status chosen, and an optional reason. */
  const [nextStatus, setNextStatus] = useState<SettableStatus | "">("");
  const [statusWhy, setStatusWhy] = useState("");
  /** "Change doctor": the doctor chosen, and an optional reason. */
  const [nextDoctor, setNextDoctor] = useState("");
  const [doctorWhy, setDoctorWhy] = useState("");

  useEffect(() => {
    if (!appointment) return;
    setPanel("none");
    setError("");
    setWhy("");
    setCancelWhy("");
    setNextStatus("");
    setStatusWhy("");
    setNextDoctor("");
    setDoctorWhy("");
    setNewDate(appointment.date);
    setNewTime(appointment.start);
    setNewLength(toMinutes(appointment.end) - toMinutes(appointment.start) || 30);
    setNewDoctor(String(appointment.doctorId));
  }, [appointment]);

  if (!appointment) return null;
  const a = appointment;
  const look = statusLook(a.status);
  const upcoming = isUpcoming(a.status);
  // Done means it happened: not for a later day (the API refuses it too).
  const laterDay = a.date > dayKey(new Date());
  const length = toMinutes(a.end) - toMinutes(a.start);

  const act = async (key: string, run: () => Promise<unknown>, said: string, showDay?: string) => {
    setBusy(key);
    setError("");
    try {
      await run();
      toast.success(said);
      await onChanged(showDay);
      onClose();
    } catch (err) {
      setError(errorText(err, "That did not work. Reload and try again."));
    } finally {
      setBusy(null);
    }
  };

  const otherDoctor = newDoctor && newDoctor !== String(a.doctorId) ? Number(newDoctor) : undefined;
  const moveProblem = lengthProblem(newTime, newLength);

  /** The old time stays on the calendar as postponed, pointing at the new one. */
  const postpone = () =>
    act(
      "postpone",
      () =>
        postponeAppointment(a.id, {
          appointment_date: newDate,
          start_time: newTime,
          duration_minutes: newLength,
          doctor_id: otherDoctor,
          reason: why.trim() || undefined,
        }),
      `Postponed to ${shortDay(newDate)} at ${newTime}.`,
      newDate,
    );

  /** The same appointment, at the new time: a correction, nothing recorded as postponed. */
  const retime = () =>
    act(
      "retime",
      () =>
        retimeAppointment(a.id, {
          appointment_date: newDate,
          start_time: newTime,
          duration_minutes: newLength,
          doctor_id: otherDoctor,
        }),
      `Now ${shortDay(newDate)}, ${newTime} for ${lengthWords(newLength)}.`,
      newDate,
    );

  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title={a.patientName}
      description={a.reason || "Appointment"}
      maxWidth="max-w-lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/admin/patients?patient=${a.patientId}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline"
          >
            <FaFolderOpen /> Patient file
          </Link>
          <Button variant="ghost" onClick={onClose} disabled={!!busy}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1", look.chip)}>
            <span className={cn("h-2 w-2 rounded-full", look.dot)} />
            {look.label}
          </span>
          {a.movedFrom && (
            <button
              type="button"
              onClick={() => onJump(a.movedFrom!)}
              className="inline-flex items-center gap-1.5 rounded-full bg-clay-50 px-2.5 py-1 text-xs font-medium text-clay-800 ring-1 ring-clay-200 hover:bg-clay-100"
            >
              <FaRedo className="text-[10px]" /> Moved here from {shortDay(a.movedFrom.date)} {a.movedFrom.start}
            </button>
          )}
        </div>

        <dl className="grid gap-2.5 rounded-xl bg-ink-50 p-4 text-sm">
          <div className="flex items-center gap-2.5">
            <FaCalendarAlt className="shrink-0 text-ink-400" />
            <dt className="sr-only">Day</dt>
            <dd className="font-medium text-ink-900">{longDay(a.date)}</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <FaClock className="shrink-0 text-ink-400" />
            <dt className="sr-only">Time</dt>
            <dd className="text-ink-800 tabular-nums">
              {a.start} – {a.end} <span className="text-ink-500">({length} min)</span>
            </dd>
          </div>
          {a.doctorName && (
            <div className="flex items-center gap-2.5">
              <FaUserMd className="shrink-0 text-ink-400" />
              <dt className="sr-only">Doctor</dt>
              <dd className="text-ink-800">{a.doctorName}</dd>
            </div>
          )}
          {a.patientPhone && (
            <div className="flex items-center gap-2.5">
              <FaPhone className="shrink-0 text-ink-400" />
              <dt className="sr-only">Phone</dt>
              <dd className="text-ink-800" dir="ltr">
                <a href={`tel:${a.patientPhone}`} className="hover:underline">
                  {a.patientPhone}
                </a>
              </dd>
            </div>
          )}
        </dl>

        {a.movedTo && (
          <button
            type="button"
            onClick={() => onJump(a.movedTo!)}
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-clay-200 bg-clay-50 px-4 py-3 text-start hover:bg-clay-100"
          >
            <span className="text-sm text-clay-800">
              Postponed to <span className="font-semibold">{shortDay(a.movedTo.date)} at {a.movedTo.start}</span>
            </span>
            <FaArrowRight className="shrink-0 text-clay-600 rtl:rotate-180" />
          </button>
        )}

        {a.notes && <p className="whitespace-pre-line rounded-xl border border-ink-100 px-4 py-3 text-sm text-ink-600">{a.notes}</p>}

        {upcoming && panel === "none" && (
          <div className="flex flex-wrap gap-2">
            {a.status === "scheduled" && can("appointments:edit") && (
              <Button
                size="sm"
                onClick={() => act("confirm", () => confirmAppointment(a.id), `${a.patientName}'s appointment is confirmed.`)}
                disabled={!!busy}
              >
                <FaCheck /> Confirm
              </Button>
            )}
            {can("appointments:edit") && !laterDay && (
              <Button
                size="sm"
                variant="soft"
                onClick={() => act("done", () => completeAppointment(a.id), `Marked done: it counts as a visit.`)}
                disabled={!!busy}
              >
                <FaCheckDouble /> Done
              </Button>
            )}
            {can("appointments:edit") && (
              <Button size="sm" variant="outline" onClick={() => setPanel("move")} disabled={!!busy}>
                <FaRedo /> Postpone or change time
              </Button>
            )}
            {can("appointments:edit") && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => act("noshow", () => markNoShow(a.id), `Marked as a no-show.`)}
                disabled={!!busy}
              >
                <FaUserSlash /> No-show
              </Button>
            )}
            {can("appointments:delete") && (
              <Button size="sm" variant="ghost" className="text-brick-700" onClick={() => setPanel("cancel")} disabled={!!busy}>
                <FaBan /> Cancel
              </Button>
            )}
          </div>
        )}

        {a.status !== "postponed" && panel === "none" && can("appointments:edit") && (
          <div className="flex flex-wrap justify-end gap-1">
            {doctors.some((d) => String(d.id) !== String(a.doctorId)) && (
              <Button size="sm" variant="ghost" onClick={() => setPanel("doctor")} disabled={!!busy}>
                <FaUserMd /> Change doctor
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => setPanel("status")} disabled={!!busy}>
              <FaExchangeAlt /> Change status
            </Button>
          </div>
        )}

        {panel === "doctor" && (
          <section className="space-y-4 border-t border-ink-100 pt-4" aria-labelledby="doctor-title">
            <h3 id="doctor-title" className="text-sm font-semibold text-ink-900">
              Change doctor
            </h3>
            <FormField label="New doctor">
              <select value={nextDoctor} onChange={(e) => setNextDoctor(e.target.value)} className={inputClass}>
                <option value="" disabled>
                  Choose a doctor
                </option>
                {doctors
                  .filter((d) => String(d.id) !== String(a.doctorId))
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
              </select>
            </FormField>
            <FormField label="Reason (optional)">
              <textarea
                value={doctorWhy}
                maxLength={500}
                rows={2}
                onChange={(e) => setDoctorWhy(e.target.value)}
                placeholder="e.g. Dr. Nasser is away that day"
                className={cn(inputClass, "resize-none")}
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setPanel("none")} disabled={!!busy}>
                Close
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  const chosen = doctors.find((d) => String(d.id) === nextDoctor);
                  if (!chosen) return;
                  act(
                    "doctor",
                    () => changeAppointmentDoctor(a.id, Number(chosen.id), doctorWhy.trim() || undefined),
                    `Now with ${chosen.name}.`,
                  );
                }}
                disabled={!!busy || !nextDoctor}
              >
                {busy === "doctor" ? "Saving…" : "Save"}
              </Button>
            </div>
          </section>
        )}

        {panel === "status" && (
          <section className="space-y-4 border-t border-ink-100 pt-4" aria-labelledby="status-title">
            <h3 id="status-title" className="text-sm font-semibold text-ink-900">
              Change status
            </h3>
            <FormField label="New status">
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as SettableStatus | "")}
                className={inputClass}
              >
                <option value="" disabled>
                  Choose a status
                </option>
                {SETTABLE_STATUSES.filter((s) => s !== a.status && !(s === "completed" && laterDay)).map((s) => (
                  <option key={s} value={s}>
                    {statusLook(s).label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Reason (optional)">
              <textarea
                value={statusWhy}
                maxLength={500}
                rows={2}
                onChange={(e) => setStatusWhy(e.target.value)}
                placeholder="e.g. The patient called to cancel"
                className={cn(inputClass, "resize-none")}
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setPanel("none")} disabled={!!busy}>
                Close
              </Button>
              <Button
                size="sm"
                onClick={() =>
                  nextStatus &&
                  act(
                    "status",
                    () => changeAppointmentStatus(a.id, nextStatus, statusWhy.trim() || undefined),
                    `Status changed to ${statusLook(nextStatus).label}.`,
                  )
                }
                disabled={!!busy || !nextStatus}
              >
                {busy === "status" ? "Saving…" : "Save"}
              </Button>
            </div>
          </section>
        )}

        {panel === "move" && (
          <div className="space-y-3 rounded-xl border border-ink-100 p-4">
            <p className="text-sm font-semibold text-ink-900">New time</p>
            <FormField label="Date" required>
              <input
                type="date"
                value={newDate}
                min={dayKey(new Date())}
                onChange={(e) => setNewDate(e.target.value)}
                className={inputClass}
              />
            </FormField>
            <TimeRangeFields start={newTime} length={newLength} onStart={setNewTime} onLength={setNewLength} />
            {doctors.length > 1 && (
              <FormField label="Doctor">
                <select value={newDoctor} onChange={(e) => setNewDoctor(e.target.value)} className={inputClass}>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
            <FormField label="Why it is postponed" hint="Optional. Kept with the postponed appointment.">
              <input
                type="text"
                value={why}
                maxLength={300}
                onChange={(e) => setWhy(e.target.value)}
                placeholder="e.g. The patient is travelling"
                className={inputClass}
              />
            </FormField>
            {moveProblem && <p className="text-sm text-brick-700">{moveProblem}</p>}
            <p className="text-xs text-ink-500">
              <span className="font-semibold text-ink-700">Postpone</span> keeps the old time on the calendar as postponed.{" "}
              <span className="font-semibold text-ink-700">Change time</span> just moves it, for a correction.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setPanel("none")} disabled={!!busy}>
                Back
              </Button>
              <Button size="sm" variant="outline" onClick={retime} disabled={!!busy || !newDate || !newTime || !!moveProblem}>
                {busy === "retime" ? "Saving…" : "Change time"}
              </Button>
              <Button size="sm" onClick={postpone} disabled={!!busy || !newDate || !newTime || !!moveProblem}>
                {busy === "postpone" ? "Moving…" : "Postpone"}
              </Button>
            </div>
          </div>
        )}

        {panel === "cancel" && (
          <div className="space-y-3 rounded-xl border border-brick-200 p-4">
            <p className="text-sm font-semibold text-ink-900">Cancel this appointment?</p>
            <FormField label="Reason" hint="Optional. Kept in the appointment's notes.">
              <input
                type="text"
                value={cancelWhy}
                maxLength={500}
                onChange={(e) => setCancelWhy(e.target.value)}
                placeholder="e.g. The patient called to cancel"
                className={inputClass}
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setPanel("none")} disabled={!!busy}>
                Keep it
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => act("cancel", () => cancelAppointment(a.id, cancelWhy.trim()), "Appointment cancelled.")}
                disabled={!!busy}
              >
                {busy === "cancel" ? "Cancelling…" : "Cancel appointment"}
              </Button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-brick-50 px-3.5 py-2.5 text-sm text-brick-700">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
