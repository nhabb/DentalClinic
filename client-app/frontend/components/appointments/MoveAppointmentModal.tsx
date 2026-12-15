"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FaArrowDown } from "react-icons/fa";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { FormField, inputClass } from "@/components/ui/FormField";
import { useLengthWords } from "@/components/appointments/TimeRangeFields";
import type { MoveTarget } from "@/components/appointments/CalendarTimeGrid";
import { errorText } from "@/lib/api/request";
import { usePermissions } from "@/lib/permissions";
import { planIncludes } from "@/lib/plan";
import { useTranslation } from "@/lib/i18n";
import { postponeAppointment, retimeAppointment, type DoctorOption } from "@/lib/api/appointments";
import { fromDayKey, hhmm, toMinutes, type CalAppointment } from "@/lib/appointments/calendar";

export interface PendingMove {
  appt: CalAppointment;
  to: MoveTarget;
}

/**
 * Where an appointment dropped on the calendar goes, and how: "Change time"
 * moves the same appointment (a correction, or a change agreed with the
 * patient); "Postpone" keeps the old time on the calendar as postponed,
 * pointing at the new one, and sends the booking confirmation for the new
 * time on a plan with reminders. Words under apptMove.*.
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
  const { t, language } = useTranslation();
  const lengthWords = useLengthWords();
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
  const dayWords = (key: string) =>
    fromDayKey(key).toLocaleDateString(language, { weekday: "short", day: "numeric", month: "short" });
  const fromLength = toMinutes(appt.end) - toMinutes(appt.start);
  const toDoctor = to.doctorId && to.doctorId !== String(appt.doctorId) ? to.doctorId : undefined;
  const toDoctorName = toDoctor ? (doctors.find((d) => d.id === toDoctor)?.name ?? t("apptMove.anotherDoctor")) : appt.doctorName;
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
        toast.success(
          t("apptMove.movedToast")
            .replace("{name}", appt.patientName)
            .replace("{when}", `${dayWords(to.date)}, ${to.start}–${toEnd}`),
        );
      } else {
        await postponeAppointment(appt.id, {
          appointment_date: to.date,
          start_time: to.start,
          duration_minutes: to.length,
          doctor_id: toDoctor ? Number(toDoctor) : undefined,
          reason: why.trim() || undefined,
        });
        toast.success(
          t("apptDialog.postponedToast").replace(
            "{when}",
            t("apptDialog.dayAt").replace("{day}", dayWords(to.date)).replace("{time}", to.start),
          ),
        );
      }
      await onDone(to.date);
      onClose();
    } catch (err) {
      setError(errorText(err, t("apptMove.failed")));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title={t("apptMove.title").replace("{name}", appt.patientName)}
      description={appt.reason || t("apptDialog.appointment")}
      maxWidth="max-w-md"
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={!!busy}>
            {t("common.cancel")}
          </Button>
          <Button variant="outline" onClick={() => run("retime")} disabled={!!busy}>
            {busy === "retime" ? t("common.saving") : t("apptMove.changeTime")}
          </Button>
          <Button onClick={() => run("postpone")} disabled={!!busy}>
            {busy === "postpone" ? t("apptMove.moving") : t("apptDialog.postpone")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl bg-ink-50 p-4 text-sm">
          <p className="text-xs font-medium text-ink-500">{t("apptMove.from")}</p>
          <p className="mt-0.5 text-ink-700 line-through decoration-ink-300">
            {dayWords(appt.date)}, {appt.start}–{appt.end} ({lengthWords(fromLength)}) · {appt.doctorName}
          </p>
          <FaArrowDown className="my-2 text-xs text-ink-400" />
          <p className="text-xs font-medium text-brand-700">{t("apptMove.to")}</p>
          <p className="mt-0.5 font-semibold text-ink-900">
            {dayWords(to.date)}, {to.start}–{toEnd} ({lengthWords(to.length)}) · {toDoctorName}
          </p>
        </div>

        <FormField label={t("apptMove.why")} hint={t("apptMove.whyHint")}>
          <input
            type="text"
            value={why}
            maxLength={300}
            onChange={(e) => setWhy(e.target.value)}
            placeholder={t("apptDialog.travellingPlaceholder")}
            className={inputClass}
          />
        </FormField>

        <p className="text-xs text-ink-500">
          {remindersInPlan ? t("apptMove.explainWithReminders") : t("apptMove.explain")}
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
