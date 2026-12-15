"use client";

import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Ban, Check, CheckCheck, ChevronRight, FolderOpen, UserX } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { FormField, inputClass } from "@/components/ui/FormField";
import { CountryFlag } from "@/components/ui/CountryPicker";
import { formatPhone } from "@/components/ui/PhoneField";
import { TimeRangeFields, lengthProblem, useLengthWords } from "@/components/appointments/TimeRangeFields";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import { usePermissions } from "@/lib/permissions";
import { useTranslation } from "@/lib/i18n";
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
  reschedule: "apptDialog.reschedule",
  doctor: "apptDialog.changeDoctor",
  status: "apptDialog.changeStatus",
  cancel: "apptDialog.cancelAppointment",
};

/** One line of the details: what it is, its value, and the act that changes it. */
function Detail({ label, children, action }: { label: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-4 py-3">
      <dt className="w-16 shrink-0 text-sm text-ink-500 sm:w-20">{label}</dt>
      <dd className="min-w-0 flex-1 text-sm font-medium text-ink-900">{children}</dd>
      {action}
    </div>
  );
}

/** The act beside a detail line ("Change", "Reschedule"). */
function LineAction({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="-me-2 inline-flex shrink-0 items-center gap-0.5 rounded-md px-2 py-1.5 text-sm font-medium text-brand-700 transition-colors hover:bg-brand-50 disabled:pointer-events-none disabled:opacity-50"
    >
      {label}
      <ChevronRight aria-hidden className="h-4 w-4 rtl:rotate-180" />
    </button>
  );
}

/** One way an upcoming appointment can end. */
type Outcome = {
  key: string;
  label: string;
  Icon: ComponentType<{ className?: string }>;
  tone: string;
  run: () => void;
};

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
 * One appointment, and what can still happen to it, all in sight: each
 * detail line carries the act that changes it (status, when, doctor), the
 * ways an upcoming appointment ends sit side by side under them (done,
 * no-show, cancel), and Confirm, for a patient's own request, is the
 * dialog's main button. An act that needs more opens in the dialog itself,
 * with a way back. Each asks for the permission the API asks for. Every word
 * is in the page's language (apptDialog.*), dates too.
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
  const { t, language } = useTranslation();
  const lengthWords = useLengthWords();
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
  const statusWord = (status: string) => t(`apptStatus.${status}`);
  const longDay = (key: string) =>
    fromDayKey(key).toLocaleDateString(language, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const shortDay = (key: string) =>
    fromDayKey(key).toLocaleDateString(language, { weekday: "short", day: "numeric", month: "short" });
  const dayAt = (key: string, time: string) =>
    t("apptDialog.dayAt").replace("{day}", shortDay(key)).replace("{time}", time);
  const upcoming = isUpcoming(a.status);
  // Done means it happened: not for a later day (the API refuses it too).
  const laterDay = a.date > dayKey(new Date());
  const length = toMinutes(a.end) - toMinutes(a.start);
  const phone = a.patientPhone ? formatPhone(a.patientPhone) : null;
  const canEdit = can("appointments:edit");
  const otherDoctors = doctors.filter((d) => String(d.id) !== String(a.doctorId));
  const saving = t("common.saving");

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
      setError(errorText(err, t("apptDialog.failed")));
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
          t("apptDialog.postponedToast").replace("{when}", dayAt(newDate, newTime)),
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
          t("apptDialog.movedToast")
            .replace("{when}", dayAt(newDate, newTime))
            .replace("{length}", lengthWords(newLength)),
          newDate,
        );

  const canConfirm = a.status === "scheduled" && canEdit;
  const canReschedule = upcoming && canEdit;
  const canChangeStatus = canEdit && a.status !== "postponed";
  const canChangeDoctor = canChangeStatus && otherDoctors.length > 0;
  // How an upcoming appointment ends, side by side: each is one press, Cancel asks why.
  const outcomes: Outcome[] = [];
  if (upcoming && canEdit && !laterDay) {
    outcomes.push({
      key: "done",
      label: t("apptDialog.markDone"),
      Icon: CheckCheck,
      tone: "text-leaf-600",
      run: () => act("done", () => completeAppointment(a.id), t("apptDialog.markedDone")),
    });
  }
  if (upcoming && canEdit) {
    outcomes.push({
      key: "noshow",
      label: t("apptDialog.noShow"),
      Icon: UserX,
      tone: "text-brick-600",
      run: () => act("noshow", () => markNoShow(a.id), t("apptDialog.markedNoShow")),
    });
  }
  if (upcoming && can("appointments:delete")) {
    outcomes.push({ key: "cancel", label: t("apptDialog.cancel"), Icon: Ban, tone: "text-ink-500", run: () => open("cancel") });
  }

  const footer =
    view === "details" ? (
      <div className="flex items-center justify-between gap-2">
        <Link
          href={`/admin/patients?patient=${a.patientId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
        >
          <FolderOpen className="h-4 w-4" /> {t("apptDialog.patientFile")}
        </Link>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={!!busy}>
            {t("common.close")}
          </Button>
          {canConfirm && (
            <Button
              size="sm"
              onClick={() =>
                act("confirm", () => confirmAppointment(a.id), t("apptDialog.confirmedToast").replace("{name}", a.patientName))
              }
              disabled={!!busy}
            >
              <Check /> {busy === "confirm" ? saving : t("common.confirm")}
            </Button>
          )}
        </div>
      </div>
    ) : (
      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={() => open("details")} disabled={!!busy}>
          {view === "cancel" ? t("apptDialog.keepIt") : t("common.back")}
        </Button>
        {view === "reschedule" && (
          <Button size="sm" onClick={reschedule} disabled={!!busy || !newDate || !newTime || !!moveProblem}>
            {busy === "reschedule" ? saving : keepRecord ? t("apptDialog.postpone") : t("apptDialog.move")}
          </Button>
        )}
        {view === "doctor" && (
          <Button
            size="sm"
            onClick={() => {
              const chosen = doctors.find((d) => String(d.id) === nextDoctor);
              if (chosen) {
                act(
                  "doctor",
                  () => changeAppointmentDoctor(a.id, Number(chosen.id), doctorWhy.trim() || undefined),
                  t("apptDialog.nowWith").replace("{doctor}", chosen.name),
                );
              }
            }}
            disabled={!!busy || !nextDoctor}
          >
            {busy === "doctor" ? saving : t("common.save")}
          </Button>
        )}
        {view === "status" && (
          <Button
            size="sm"
            onClick={() =>
              nextStatus &&
              act(
                "status",
                () => changeAppointmentStatus(a.id, nextStatus, statusWhy.trim() || undefined),
                t("apptDialog.statusChanged").replace("{status}", statusWord(nextStatus)),
              )
            }
            disabled={!!busy || !nextStatus}
          >
            {busy === "status" ? saving : t("common.save")}
          </Button>
        )}
        {view === "cancel" && (
          <Button
            size="sm"
            variant="destructive"
            onClick={() => act("cancel", () => cancelAppointment(a.id, cancelWhy.trim()), t("apptDialog.cancelledToast"))}
            disabled={!!busy}
          >
            {busy === "cancel" ? t("apptDialog.cancelling") : t("apptDialog.cancelAppointment")}
          </Button>
        )}
      </div>
    );

  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title={a.patientName}
      description={a.reason || t("apptDialog.appointment")}
      maxWidth="max-w-lg"
      footer={footer}
    >
      {view === "details" ? (
        <div className="space-y-6">
          <dl className="divide-y divide-ink-100 border-y border-ink-100">
            <Detail
              label={t("common.status")}
              action={canChangeStatus && <LineAction label={t("apptDialog.change")} onClick={() => open("status")} disabled={!!busy} />}
            >
              <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1", look.chip)}>
                <span className={cn("h-2 w-2 rounded-full", look.dot)} />
                {statusWord(a.status)}
              </span>
              {a.movedFrom && (
                <button
                  type="button"
                  onClick={() => onJump(a.movedFrom!)}
                  className="mt-1.5 block text-xs font-normal text-clay-800 hover:underline"
                >
                  {t("apptDialog.movedFrom").replace("{when}", dayAt(a.movedFrom.date, a.movedFrom.start))}
                </button>
              )}
            </Detail>
            <Detail
              label={t("apptDialog.when")}
              action={canReschedule && <LineAction label={t("apptDialog.reschedule")} onClick={() => open("reschedule")} disabled={!!busy} />}
            >
              <span className="block">{longDay(a.date)}</span>
              <span className="block font-normal text-ink-500 tabular-nums">
                {a.start} – {a.end} · {lengthWords(length)}
              </span>
            </Detail>
            {a.doctorName && (
              <Detail
                label={t("apptDialog.doctor")}
                action={canChangeDoctor && <LineAction label={t("apptDialog.change")} onClick={() => open("doctor")} disabled={!!busy} />}
              >
                {a.doctorName}
              </Detail>
            )}
            {phone && (
              <Detail label={t("apptDialog.phone")}>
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
                {t("apptDialog.postponedTo")} <span className="font-semibold">{dayAt(a.movedTo.date, a.movedTo.start)}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-clay-600 rtl:rotate-180" />
            </button>
          )}

          {a.notes && (
            <div>
              <p className="text-sm text-ink-500">{t("common.notes")}</p>
              <p className="mt-1 whitespace-pre-line text-sm text-ink-800">{a.notes}</p>
            </div>
          )}

          {outcomes.length > 0 && (
            <section aria-labelledby="outcome-title">
              <h3 id="outcome-title" className="mb-2 text-sm text-ink-500">
                {t("apptDialog.outcome")}
              </h3>
              <div
                className={cn(
                  "grid gap-px overflow-hidden rounded-lg border border-ink-200 bg-ink-200",
                  outcomes.length === 3 ? "grid-cols-3" : outcomes.length === 2 ? "grid-cols-2" : "grid-cols-1",
                )}
              >
                {outcomes.map(({ key, label, Icon, tone, run }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={run}
                    disabled={!!busy}
                    className="flex flex-col items-center justify-center gap-1.5 bg-card px-2 py-3.5 text-sm font-medium text-ink-800 transition-colors hover:bg-ink-50 disabled:opacity-50"
                  >
                    <Icon className={cn("h-[18px] w-[18px]", tone)} />
                    {busy === key ? saving : label}
                  </button>
                ))}
              </div>
            </section>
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
            {t(VIEW_TITLE[view])}
          </button>

          {view === "reschedule" && (
            <div className="space-y-4">
              <div role="radiogroup" aria-label={t("apptDialog.howToReschedule")} className="flex flex-col gap-2 sm:flex-row">
                <Choice
                  selected={keepRecord}
                  onSelect={() => setKeepRecord(true)}
                  title={t("apptDialog.postpone")}
                  detail={t("apptDialog.postponeDetail")}
                />
                <Choice
                  selected={!keepRecord}
                  onSelect={() => setKeepRecord(false)}
                  title={t("apptDialog.move")}
                  detail={t("apptDialog.moveDetail")}
                />
              </div>
              <FormField label={t("common.date")} required>
                <input type="date" value={newDate} min={dayKey(new Date())} onChange={(e) => setNewDate(e.target.value)} className={inputClass} />
              </FormField>
              <TimeRangeFields start={newTime} length={newLength} onStart={setNewTime} onLength={setNewLength} />
              {doctors.length > 1 && (
                <FormField label={t("apptDialog.doctor")}>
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
                <FormField label={t("apptDialog.reasonOptional")}>
                  <input
                    type="text"
                    value={why}
                    maxLength={300}
                    onChange={(e) => setWhy(e.target.value)}
                    placeholder={t("apptDialog.travellingPlaceholder")}
                    className={inputClass}
                  />
                </FormField>
              )}
              {moveProblem && <p className="text-sm text-brick-700">{t(moveProblem)}</p>}
            </div>
          )}

          {view === "doctor" && (
            <div className="space-y-4">
              <p className="text-sm text-ink-600">
                {t("apptDialog.sameTimeOtherDoctor")
                  .replace("{day}", shortDay(a.date))
                  .replace("{start}", a.start)
                  .replace("{end}", a.end)}
              </p>
              <FormField label={t("apptDialog.newDoctor")}>
                <select value={nextDoctor} onChange={(e) => setNextDoctor(e.target.value)} className={inputClass}>
                  <option value="" disabled>
                    {t("apptDialog.chooseDoctor")}
                  </option>
                  {otherDoctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label={t("apptDialog.reasonOptional")}>
                <textarea
                  value={doctorWhy}
                  maxLength={500}
                  rows={2}
                  onChange={(e) => setDoctorWhy(e.target.value)}
                  placeholder={t("apptDialog.awayPlaceholder")}
                  className={cn(inputClass, "h-auto resize-none py-2.5")}
                />
              </FormField>
            </div>
          )}

          {view === "status" && (
            <div className="space-y-4">
              <FormField label={t("apptDialog.newStatus")}>
                <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value as SettableStatus | "")} className={inputClass}>
                  <option value="" disabled>
                    {t("apptDialog.chooseStatus")}
                  </option>
                  {SETTABLE_STATUSES.filter((s) => s !== a.status && !(s === "completed" && laterDay)).map((s) => (
                    <option key={s} value={s}>
                      {statusWord(s)}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label={t("apptDialog.reasonOptional")}>
                <textarea
                  value={statusWhy}
                  maxLength={500}
                  rows={2}
                  onChange={(e) => setStatusWhy(e.target.value)}
                  placeholder={t("apptDialog.calledPlaceholder")}
                  className={cn(inputClass, "h-auto resize-none py-2.5")}
                />
              </FormField>
            </div>
          )}

          {view === "cancel" && (
            <div className="space-y-4">
              <p className="text-sm text-ink-700">
                {t("apptDialog.cancelNote").replace("{name}", a.patientName).replace("{when}", dayAt(a.date, a.start))}
              </p>
              <FormField label={t("apptDialog.reasonOptional")}>
                <input
                  type="text"
                  value={cancelWhy}
                  maxLength={500}
                  onChange={(e) => setCancelWhy(e.target.value)}
                  placeholder={t("apptDialog.calledPlaceholder")}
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
