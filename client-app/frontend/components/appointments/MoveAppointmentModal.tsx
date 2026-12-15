"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FaArrowDown } from "react-icons/fa";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { FormField, inputClass } from "@/components/ui/FormField";
import { lengthWords } from "@/components/appointments/TimeRangeFields";
import type { MoveTarget } from "@/components/appointments/CalendarTimeGrid";
import { errorText } from "@/lib/api/request";
import { usePermissions } from "@/lib/permissions";
import { planIncludes } from "@/lib/plan";
import { postponeAppointment, retimeAppointment, type DoctorOption } from "@/lib/api/appointments";
import { fromDayKey, hhmm, toMinutes, type CalAppointment } from "@/lib/appointments/calendar";

export interface PendingMove {
  appt: CalAppointment;
  to: MoveTarget;
}

const dayWords = (key: string) =>
  fromDayKey(key).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

/**
 * Where an appointment dropped on the calendar goes, and how: "Change time"
 * moves the same appointment (a correction, or a change agreed with the
 * patient); "Postpone" keeps the old time on the calendar as postponed,
 * pointing at the new one. The patient is told the new time either way.
 */
export function MoveAppointmentModal({
  move,
  doctors,
  onClose,
  onDone,
}: {
  move: PendingMove | null;
  doctors: DoctorOption[];
  onClose: () => void;
  /** After the move: reload and show the day it went to. */
  onDone: (showDay: string) => Promise<void> | void;
}) {
  const [why, setWhy] = useState("");
  // Only Postpone sends anything (the booking confirmation), and only on a plan with reminders.
  const remindersInPlan = planIncludes(usePermissions().user?.access, "whatsapp");
  const [busy, setBusy] = useState<"retime" | "postpone" | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setWhy("");
    setError("");
  }, [move]);

  if (!move) return null;
  const { appt, to } = move;
  const fromLength = toMinutes(appt.end) - toMinutes(appt.start);
  const toDoctor = to.doctorId && to.doctorId !== String(appt.doctorId) ? to.doctorId : undefined;
  const toDoctorName = toDoctor ? (doctors.find((d) => d.id === toDoctor)?.name ?? "another doctor") : appt.doctorName;
  const toEnd = hhmm(toMinutes(to.start) + to.length);

  const run = async (kind: "retime" | "postpone") => {
    setBusy(kind);
    setError("");
    try {
      if (kind === "retime") {
        await retimeAppointment(appt.id, {
          appointment_date: to.date,
          start_time: to.start,
          duration_minutes: to.length,
          doctor_id: toDoctor ? Number(toDoctor) : undefined,
        });
        toast.success(`${appt.patientName}: now ${dayWords(to.date)}, ${to.start}–${toEnd}.`);
      } else {
        await postponeAppointment(appt.id, {
          appointment_date: to.date,
          start_time: to.start,
          duration_minutes: to.length,
          doctor_id: toDoctor ? Number(toDoctor) : undefined,
          reason: why.trim() || undefined,
        });
        toast.success(`Postponed to ${dayWords(to.date)} at ${to.start}.`);
      }
      await onDone(to.date);
      onClose();
    } catch (err) {
      setError(errorText(err, "Could not move the appointment; it is unchanged."));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title={`Move ${appt.patientName}?`}
      description={appt.reason || "Appointment"}
      maxWidth="max-w-md"
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={!!busy}>
            Cancel
          </Button>
          <Button variant="outline" onClick={() => run("retime")} disabled={!!busy}>
            {busy === "retime" ? "Saving…" : "Change time"}
          </Button>
          <Button onClick={() => run("postpone")} disabled={!!busy}>
            {busy === "postpone" ? "Moving…" : "Postpone"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl bg-ink-50 p-4 text-sm">
          <p className="text-xs font-medium text-ink-500">From</p>
          <p className="mt-0.5 text-ink-700 line-through decoration-ink-300">
            {dayWords(appt.date)}, {appt.start}–{appt.end} ({lengthWords(fromLength)}) · {appt.doctorName}
          </p>
          <FaArrowDown className="my-2 text-xs text-ink-400" />
          <p className="text-xs font-medium text-brand-700">To</p>
          <p className="mt-0.5 font-semibold text-ink-900">
            {dayWords(to.date)}, {to.start}–{toEnd} ({lengthWords(to.length)}) · {toDoctorName}
          </p>
        </div>

        <FormField label="Why it is postponed" hint="Optional. Only kept when you choose Postpone.">
          <input
            type="text"
            value={why}
            maxLength={300}
            onChange={(e) => setWhy(e.target.value)}
            placeholder="e.g. The patient is travelling"
            className={inputClass}
          />
        </FormField>

        <p className="text-xs text-ink-500">
          <span className="font-semibold text-ink-700">Change time</span> just moves it (a correction).{" "}
          <span className="font-semibold text-ink-700">Postpone</span> also keeps the old time on the calendar as
          postponed
          {remindersInPlan
            ? ", and sends the patient a booking confirmation for the new time when that reminder is on."
            : "."}
        </p>

        {error && (
          <p role="alert" className="rounded-xl bg-brick-50 px-3.5 py-2.5 text-sm text-brick-700">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
