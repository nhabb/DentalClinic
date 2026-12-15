"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FaCalendarCheck, FaCalendarPlus } from "react-icons/fa";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { FormField, inputClass } from "@/components/ui/FormField";
import { PatientPicker } from "@/components/appointments/PatientPicker";
import { NewPatientFields, draftFrom, draftProblem, type NewPatientDraft } from "@/components/appointments/NewPatientFields";
import { TimeRangeFields, lengthProblem } from "@/components/appointments/TimeRangeFields";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import {
  createDirectAppointment,
  loadBookableDoctors,
  type DoctorOption,
  type PatientOption,
} from "@/lib/api/appointments";
import { createQuickPatient } from "@/lib/api/patients";
import { usePermissions } from "@/lib/permissions";
import { planIncludes } from "@/lib/plan";
import { sessionUserId } from "@/lib/auth/session-keys";
import { dayKey, toMinutes } from "@/lib/appointments/calendar";

/** "past": a visit that already happened, which counts as a visit. "upcoming": a booking, confirmed at once. */
export type AppointmentMode = "past" | "upcoming";

const pad = (n: number) => String(n).padStart(2, "0");
/** The browser's own calendar day, not the UTC one, which is yesterday's late at night. */
const localDay = dayKey;
const nowMinutes = () => new Date().getHours() * 60 + new Date().getMinutes();

/** Today at the last quarter hour for a visit just made; tomorrow at nine for a booking. */
function defaultsFor(mode: AppointmentMode) {
  if (mode === "upcoming") {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return { date: localDay(tomorrow), time: "09:00" };
  }
  const quarter = Math.floor(nowMinutes() / 15) * 15;
  return { date: localDay(new Date()), time: `${pad(Math.floor(quarter / 60))}:${pad(quarter % 60)}` };
}

/** Whether a moment is later than now. */
function isLater(date: string, time: string): boolean {
  const today = localDay(new Date());
  return date > today || (date === today && toMinutes(time) > nowMinutes());
}

/** Why this moment does not fit the mode, or null. The API checks the same. */
function timingProblem(mode: AppointmentMode, date: string, time: string): string | null {
  const later = isLater(date, time);
  if (mode === "past" && later) return "A visit that already happened can't be in the future.";
  if (mode === "upcoming" && !later) return "An upcoming appointment must be later than now.";
  return null;
}

/** A time picked on the calendar: the form opens on it, in the mode the moment calls for. */
export interface AppointmentPreset {
  date?: string;
  time?: string;
  doctorId?: string;
  /** Left out: from the moment (a later one is upcoming). */
  mode?: AppointmentMode;
}

/**
 * Adds an appointment with no free slot behind it, from the patient file or
 * the calendar: a walk-in or any visit that already happened (saved as
 * completed, so it counts as a visit at once), or an upcoming time agreed
 * with the patient (saved confirmed: staff booked it). The API refuses a time
 * the doctor is already booked and takes any free slot under it off online
 * booking. Without a patient, the form starts by finding one, or by typing
 * a new patient's name and phone (with `patients:create`): they are added
 * when the appointment is saved and their file is completed when they come.
 */
export function AddAppointmentModal({
  patient,
  open,
  initialMode,
  preset,
  onClose,
  onAdded,
}: {
  patient?: { id: number; name: string };
  open: boolean;
  /** Left out with a preset: past or upcoming from the preset's moment. */
  initialMode?: AppointmentMode;
  preset?: AppointmentPreset;
  onClose: () => void;
  /** What was added, so the caller can count a visit or jump to it without reloading. */
  onAdded: (added: { status: "completed" | "confirmed"; date: string }) => Promise<void> | void;
}) {
  const [mode, setMode] = useState<AppointmentMode>(initialMode ?? "past");
  const [chosenPatient, setChosenPatient] = useState<PatientOption | null>(null);
  /** Someone new being typed in, instead of a patient found. */
  const [newPatient, setNewPatient] = useState<NewPatientDraft | null>(null);
  const { can, user: signedIn } = usePermissions();
  const [doctors, setDoctors] = useState<DoctorOption[] | null>(null);
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState(() => defaultsFor(initialMode ?? "past").date);
  const [time, setTime] = useState(() => defaultsFor(initialMode ?? "past").time);
  const [length, setLength] = useState(30);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // A fresh form each time it opens, on the preset moment or the mode's default.
  useEffect(() => {
    if (!open) return;
    const presetMoment = preset?.date && preset?.time ? { date: preset.date, time: preset.time } : null;
    // A day alone is upcoming when it is after today.
    const later = presetMoment
      ? isLater(presetMoment.date, presetMoment.time)
      : !!preset?.date && preset.date > localDay(new Date());
    const startMode = initialMode ?? preset?.mode ?? (later ? "upcoming" : "past");
    const d = presetMoment ?? { ...defaultsFor(startMode), ...(preset?.date ? { date: preset.date } : {}) };
    setMode(startMode);
    setDate(d.date);
    setTime(d.time);
    setLength(30);
    setReason("");
    setError("");
    setChosenPatient(null);
    setNewPatient(null);
    // The calendar's doctor, or nobody yet: the effect below then picks the
    // signed-in doctor. Never the doctor of the last time the form was open.
    setDoctorId(preset?.doctorId ?? "");
  }, [open, initialMode, preset]);

  useEffect(() => {
    if (!open || doctors) return;
    loadBookableDoctors()
      .then(setDoctors)
      .catch(() => setDoctors([]));
  }, [open, doctors]);

  // No doctor chosen: the signed-in doctor, else the first.
  useEffect(() => {
    if (!open || !doctors?.length || doctorId) return;
    const me = sessionUserId();
    setDoctorId((doctors.find((d) => d.id === me) ?? doctors[0]).id);
  }, [open, doctors, doctorId]);

  const switchMode = (next: AppointmentMode) => {
    if (next === mode) return;
    const d = defaultsFor(next);
    setMode(next);
    setDate(d.date);
    setTime(d.time);
    setError("");
  };

  const who = patient ?? chosenPatient;
  const today = localDay(new Date());
  const newProblem = !who && newPatient ? draftProblem(newPatient) : null;
  const problem = (date && time ? timingProblem(mode, date, time) : null) ?? lengthProblem(time, length);
  const ready = (!!who || (!!newPatient && !newProblem)) && !!doctorId && !!date && !!time && !problem;

  const submit = async () => {
    if (!ready) return;
    setBusy(true);
    setError("");
    const status = mode === "past" ? "completed" : "confirmed";
    try {
      let target: { id: number; name: string } | null = who;
      if (!target && newPatient) {
        const first = newPatient.first.trim();
        const last = newPatient.last.trim();
        const phone = newPatient.phone.trim();
        const created = await createQuickPatient({ first_name: first, last_name: last, phone });
        const added = { id: Number(created.id), name: `${first} ${last}`, phone, email: "" };
        // Added now: a booking that fails next is retried for them, not for a second copy.
        setChosenPatient(added);
        setNewPatient(null);
        target = added;
      }
      if (!target) return;
      await createDirectAppointment({
        patient_id: target.id,
        doctor_id: Number(doctorId),
        appointment_date: date,
        start_time: time,
        duration_minutes: length,
        status,
        reason: reason.trim() || undefined,
      });
      toast.success(mode === "past" ? `Visit recorded for ${target.name}.` : `Appointment booked and confirmed for ${target.name}.`);
      await onAdded({ status, date });
      onClose();
    } catch (err) {
      setError(errorText(err, "Could not add the appointment."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      isOpen={open}
      onClose={() => !busy && onClose()}
      title="Add appointment"
      description={patient?.name ?? "Find the patient, then the time."}
      maxWidth="max-w-lg"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!ready || busy}>
            {busy ? "Saving…" : mode === "past" ? "Record visit" : "Book appointment"}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {!patient &&
          (newPatient && !chosenPatient ? (
            <NewPatientFields
              value={newPatient}
              onChange={setNewPatient}
              onCancel={() => setNewPatient(null)}
              onUseExisting={(p) => {
                setChosenPatient(p);
                setNewPatient(null);
              }}
            />
          ) : (
            <FormField label="Patient" required>
              <PatientPicker
                value={chosenPatient}
                onChange={setChosenPatient}
                autoFocus
                onNew={can("patients:create") ? (query) => setNewPatient(draftFrom(query)) : undefined}
              />
            </FormField>
          ))}

        <div role="radiogroup" aria-label="Kind of appointment" className="grid grid-cols-2 gap-2">
          {(
            [
              ["past", FaCalendarCheck, "Already happened", "Counts as a visit now"],
              ["upcoming", FaCalendarPlus, "Upcoming", "Confirmed straight away"],
            ] as const
          ).map(([value, Icon, label, hint]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={mode === value}
              onClick={() => switchMode(value)}
              className={cn(
                "flex items-start gap-3 rounded-xl border p-3 text-start transition-colors",
                mode === value ? "border-brand-400 bg-brand-50 ring-2 ring-brand-500/15" : "border-ink-200 hover:border-ink-300 hover:bg-ink-50",
              )}
            >
              <Icon className={cn("mt-0.5 shrink-0", mode === value ? "text-brand-600" : "text-ink-400")} />
              <span className="min-w-0">
                <span className={cn("block text-sm font-semibold", mode === value ? "text-brand-700" : "text-ink-800")}>{label}</span>
                <span className="block text-xs text-ink-500">{hint}</span>
              </span>
            </button>
          ))}
        </div>

        <FormField label="Doctor" required>
          <select
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            className={inputClass}
            disabled={!doctors || doctors.length === 0}
          >
            {!doctors && <option value="">Loading…</option>}
            {doctors?.length === 0 && <option value="">No active doctors</option>}
            {doctors?.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Date" required>
          <input
            type="date"
            value={date}
            max={mode === "past" ? today : undefined}
            min={mode === "upcoming" ? today : undefined}
            onChange={(e) => setDate(e.target.value)}
            className={inputClass}
          />
        </FormField>

        <TimeRangeFields start={time} length={length} onStart={setTime} onLength={setLength} />

        <FormField label="Reason" hint="Optional. Shown in the patient's history and on the calendar.">
          <input
            type="text"
            value={reason}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
            placeholder={mode === "past" ? "e.g. Walk-in, tooth pain" : "e.g. Check-up, cleaning"}
            className={inputClass}
          />
        </FormField>

        {(problem || error) && (
          <p role="alert" className="rounded-xl bg-brick-50 px-3.5 py-2.5 text-sm text-brick-700">
            {problem || error}
          </p>
        )}
        {newProblem && !problem && !error && <p className="text-xs text-ink-500">{newProblem}</p>}
        {mode === "upcoming" && !problem && !error && (
          <p className="text-xs text-ink-500">
            No free slot is needed, and it is confirmed straight away: you booked it. If the doctor already has an
            appointment then you&apos;ll be told
            {planIncludes(signedIn?.access, "whatsapp")
              ? ", and the patient gets the booking confirmation when that reminder is on."
              : "."}
          </p>
        )}
      </div>
    </Modal>
  );
}
