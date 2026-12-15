"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { ArrowLeft, ArrowRight, Ban, CalendarClock, Check, CheckCheck, FolderOpen, MoreHorizontal, RefreshCw, Stethoscope, UserX } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { FormField, inputClass } from "@/components/ui/FormField";
import { CountryFlag } from "@/components/ui/CountryPicker";
import { DEFAULT_PHONE_COUNTRY } from "@/components/ui/PhoneField";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

/** What the dialog shows: the appointment, or one of the acts on it. */
type View = "details" | "reschedule" | "doctor" | "status" | "cancel";

const VIEW_TITLE: Record<Exclude<View, "details">, string> = {
  reschedule: "Reschedule",
  doctor: "Change doctor",
  status: "Change status",
  cancel: "Cancel appointment",
};

const longDay = (key: string) =>
  fromDayKey(key).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const shortDay = (key: string) =>
  fromDayKey(key).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

/** A stored phone number as people read it ("+961 70 123 456"), with its country. */
function readablePhone(raw: string): { text: string; country?: string; href: string } {
  const parsed = parsePhoneNumberFromString(raw, DEFAULT_PHONE_COUNTRY);
  return parsed
    ? { text: parsed.formatInternational(), country: parsed.country, href: parsed.getURI() }
    : { text: raw, href: `tel:${raw.replace(/[^\d+]/g, "")}` };
}

/** One line of the details: what it is, and its value. */
function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-sm text-ink-500">{label}</dt>
      <dd className="min-w-0 text-end text-sm font-medium text-ink-900">{children}</dd>
    </div>
  );
}

/** A choice of two, each with a line saying what it does. */
function Choice({
  selected,
  title,
  detail,
  onSelect,
}: {
  selected: boolean;
  title: string;
  detail: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex flex-1 items-start gap-3 rounded-lg border px-3.5 py-3 text-start transition-colors",
        selected ? "border-brand-500 bg-brand-50/60 ring-1 ring-brand-500" : "border-ink-200 hover:bg-ink-50",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
          selected ? "border-brand-600" : "border-ink-300",
        )}
      >
        {selected && <span className="h-2 w-2 rounded-full bg-brand-600" />}
      </span>
      <span>
        <span className="block text-sm font-medium text-ink-900">{title}</span>
        <span className="block text-xs text-ink-500">{detail}</span>
      </span>
    </button>
  );
}

/**
 * One appointment, and what can still happen to it. The details first, with
 * one main act for where it stands (confirm a patient's request, mark done
 * once it is the day), Reschedule beside it, and the rest in More: change
 * doctor, change status, no-show, cancel. Each act opens in the dialog
 * itself, with a way back, and asks for the permission the API asks for.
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
  const [view, setView] = useState<View>("details");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [newLength, setNewLength] = useState(30);
  const [newDoctor, setNewDoctor] = useState("");
  /** Reschedule: keep the old time as postponed, or only move it (a correction). */
  const [keepRecord, setKeepRecord] = useState(true);
  const [why, setWhy] = useState("");
  // Kept apart: a cancel reason must not become a postpone reason (and their limits differ).
  const [cancelWhy, setCancelWhy] = useState("");
  const [nextStatus, setNextStatus] = useState<SettableStatus | "">("");
  const [statusWhy, setStatusWhy] = useState("");
  const [nextDoctor, setNextDoctor] = useState("");
  const [doctorWhy, setDoctorWhy] = useState("");

  useEffect(() => {
    if (!appointment) return;
    setView("details");
    setError("");
    setWhy("");
    setCancelWhy("");
    setKeepRecord(true);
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
  const phone = a.patientPhone ? readablePhone(a.patientPhone) : null;
  const canEdit = can("appointments:edit");
  const otherDoctors = doctors.filter((d) => String(d.id) !== String(a.doctorId));

  const open = (next: View) => {
    setError("");
    setView(next);
  };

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

  const reschedule = () =>
    keepRecord
      ? // The old time stays on the calendar as postponed, pointing at the new one.
        act(
          "reschedule",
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
        )
      : // The same appointment, at the new time: a correction, nothing recorded as postponed.
        act(
          "reschedule",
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

  // The main act for where the appointment stands.
  const primary =
    a.status === "scheduled" && canEdit
      ? { key: "confirm", label: "Confirm", icon: <Check />, run: () => act("confirm", () => confirmAppointment(a.id), `${a.patientName}'s appointment is confirmed.`) }
      : upcoming && canEdit && !laterDay
        ? { key: "done", label: "Mark done", icon: <CheckCheck />, run: () => act("done", () => completeAppointment(a.id), "Marked done: it counts as a visit.") }
        : null;
  const canReschedule = upcoming && canEdit;
  const moreItems = a.status !== "postponed" && (canEdit || (upcoming && can("appointments:delete")));

  const footer =
    view === "details" ? (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`/admin/patients?patient=${a.patientId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
        >
          <FolderOpen className="h-4 w-4" /> Patient file
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {moreItems && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" disabled={!!busy} aria-label="More">
                  <MoreHorizontal /> More
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-52"
                // Escape closes the menu only: the dialog around it listens for Escape too.
                onEscapeKeyDown={(e) => e.stopPropagation()}
              >
                {primary?.key === "confirm" && upcoming && !laterDay && (
                  <DropdownMenuItem onSelect={() => act("done", () => completeAppointment(a.id), "Marked done: it counts as a visit.")}>
                    <CheckCheck /> Mark done
                  </DropdownMenuItem>
                )}
                {canEdit && otherDoctors.length > 0 && (
                  <DropdownMenuItem onSelect={() => open("doctor")}>
                    <Stethoscope /> Change doctor
                  </DropdownMenuItem>
                )}
                {canEdit && (
                  <DropdownMenuItem onSelect={() => open("status")}>
                    <RefreshCw /> Change status
                  </DropdownMenuItem>
                )}
                {upcoming && canEdit && (
                  <DropdownMenuItem onSelect={() => act("noshow", () => markNoShow(a.id), "Marked as a no-show.")}>
                    <UserX /> Mark as no-show
                  </DropdownMenuItem>
                )}
                {upcoming && can("appointments:delete") && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => open("cancel")} className="text-brick-700 focus:bg-brick-50 focus:text-brick-800">
                      <Ban /> Cancel appointment
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {canReschedule && (
            <Button variant={primary ? "outline" : "default"} size="sm" onClick={() => open("reschedule")} disabled={!!busy}>
              <CalendarClock /> Reschedule
            </Button>
          )}
          {primary && (
            <Button size="sm" onClick={primary.run} disabled={!!busy}>
              {primary.icon} {busy === primary.key ? "Saving…" : primary.label}
            </Button>
          )}
        </div>
      </div>
    ) : (
      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={() => open("details")} disabled={!!busy}>
          {view === "cancel" ? "Keep it" : "Back"}
        </Button>
        {view === "reschedule" && (
          <Button size="sm" onClick={reschedule} disabled={!!busy || !newDate || !newTime || !!moveProblem}>
            {busy === "reschedule" ? "Saving…" : keepRecord ? "Postpone" : "Move"}
          </Button>
        )}
        {view === "doctor" && (
          <Button
            size="sm"
            onClick={() => {
              const chosen = doctors.find((d) => String(d.id) === nextDoctor);
              if (chosen) {
                act("doctor", () => changeAppointmentDoctor(a.id, Number(chosen.id), doctorWhy.trim() || undefined), `Now with ${chosen.name}.`);
              }
            }}
            disabled={!!busy || !nextDoctor}
          >
            {busy === "doctor" ? "Saving…" : "Save"}
          </Button>
        )}
        {view === "status" && (
          <Button
            size="sm"
            onClick={() =>
              nextStatus &&
              act("status", () => changeAppointmentStatus(a.id, nextStatus, statusWhy.trim() || undefined), `Status changed to ${statusLook(nextStatus).label}.`)
            }
            disabled={!!busy || !nextStatus}
          >
            {busy === "status" ? "Saving…" : "Save"}
          </Button>
        )}
        {view === "cancel" && (
          <Button
            size="sm"
            variant="destructive"
            onClick={() => act("cancel", () => cancelAppointment(a.id, cancelWhy.trim()), "Appointment cancelled.")}
            disabled={!!busy}
          >
            {busy === "cancel" ? "Cancelling…" : "Cancel appointment"}
          </Button>
        )}
      </div>
    );

  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title={a.patientName}
      description={a.reason || "Appointment"}
      maxWidth="max-w-lg"
      footer={footer}
    >
      {view === "details" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1", look.chip)}>
              <span className={cn("h-2 w-2 rounded-full", look.dot)} />
              {look.label}
            </span>
            {a.movedFrom && (
              <button
                type="button"
                onClick={() => onJump(a.movedFrom!)}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-clay-800 ring-1 ring-clay-200 hover:bg-clay-50"
              >
                Moved here from {shortDay(a.movedFrom.date)} {a.movedFrom.start}
              </button>
            )}
          </div>

          <dl className="divide-y divide-ink-100 border-y border-ink-100">
            <Detail label="Day">{longDay(a.date)}</Detail>
            <Detail label="Time">
              <span className="tabular-nums">
                {a.start} – {a.end}
              </span>{" "}
              <span className="font-normal text-ink-500">· {lengthWords(length)}</span>
            </Detail>
            {a.doctorName && <Detail label="Doctor">{a.doctorName}</Detail>}
            {phone && (
              <Detail label="Phone">
                <a href={phone.href} dir="ltr" className="inline-flex items-center gap-2 tabular-nums hover:text-brand-700 hover:underline">
                  {phone.country && <CountryFlag code={phone.country} />}
                  {phone.text}
                </a>
              </Detail>
            )}
          </dl>

          {a.movedTo && (
            <button
              type="button"
              onClick={() => onJump(a.movedTo!)}
              className="flex w-full items-center justify-between gap-3 rounded-lg border border-clay-200 px-4 py-3 text-start hover:bg-clay-50"
            >
              <span className="text-sm text-clay-800">
                Postponed to <span className="font-semibold">{shortDay(a.movedTo.date)} at {a.movedTo.start}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-clay-600 rtl:rotate-180" />
            </button>
          )}

          {a.notes && (
            <div>
              <p className="text-sm text-ink-500">Notes</p>
              <p className="mt-1 whitespace-pre-line text-sm text-ink-800">{a.notes}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <button
            type="button"
            onClick={() => open("details")}
            disabled={!!busy}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-900 hover:text-brand-700"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            {VIEW_TITLE[view]}
          </button>

          {view === "reschedule" && (
            <div className="space-y-4">
              <div role="radiogroup" aria-label="How to reschedule" className="flex flex-col gap-2 sm:flex-row">
                <Choice
                  selected={keepRecord}
                  onSelect={() => setKeepRecord(true)}
                  title="Postpone"
                  detail="The old time stays on the calendar as postponed."
                />
                <Choice
                  selected={!keepRecord}
                  onSelect={() => setKeepRecord(false)}
                  title="Move"
                  detail="A correction: only the new time is kept."
                />
              </div>
              <FormField label="Date" required>
                <input type="date" value={newDate} min={dayKey(new Date())} onChange={(e) => setNewDate(e.target.value)} className={inputClass} />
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
              {keepRecord && (
                <FormField label="Reason (optional)">
                  <input
                    type="text"
                    value={why}
                    maxLength={300}
                    onChange={(e) => setWhy(e.target.value)}
                    placeholder="e.g. The patient is travelling"
                    className={inputClass}
                  />
                </FormField>
              )}
              {moveProblem && <p className="text-sm text-brick-700">{moveProblem}</p>}
            </div>
          )}

          {view === "doctor" && (
            <div className="space-y-4">
              <p className="text-sm text-ink-600">
                Same day and time, with another doctor: {shortDay(a.date)}, {a.start} – {a.end}.
              </p>
              <FormField label="New doctor">
                <select value={nextDoctor} onChange={(e) => setNextDoctor(e.target.value)} className={inputClass}>
                  <option value="" disabled>
                    Choose a doctor
                  </option>
                  {otherDoctors.map((d) => (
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
                  placeholder="e.g. The doctor is away that day"
                  className={cn(inputClass, "h-auto resize-none py-2.5")}
                />
              </FormField>
            </div>
          )}

          {view === "status" && (
            <div className="space-y-4">
              <FormField label="New status">
                <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value as SettableStatus | "")} className={inputClass}>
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
                  className={cn(inputClass, "h-auto resize-none py-2.5")}
                />
              </FormField>
            </div>
          )}

          {view === "cancel" && (
            <div className="space-y-4">
              <p className="text-sm text-ink-700">
                {a.patientName}, {shortDay(a.date)} at {a.start}. The time is freed for someone else.
              </p>
              <FormField label="Reason (optional)">
                <input
                  type="text"
                  value={cancelWhy}
                  maxLength={500}
                  onChange={(e) => setCancelWhy(e.target.value)}
                  placeholder="e.g. The patient called to cancel"
                  className={inputClass}
                />
              </FormField>
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-brick-50 px-3.5 py-2.5 text-sm text-brick-700">
          {error}
        </p>
      )}
    </Modal>
  );
}
