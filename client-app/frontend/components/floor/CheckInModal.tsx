"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { FormField, inputClass } from "@/components/ui/FormField";
import { PatientPicker } from "@/components/appointments/PatientPicker";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import { useTranslation } from "@/lib/i18n";
import { checkInPatient, type FloorBoard } from "@/lib/api/floor";
import type { PatientOption } from "@/lib/api/appointments";

type Tab = "appointments" | "walk-in";

/**
 * Checks a patient in to the waiting area: one of today's appointments with
 * one click, or a walk-in (who gets an appointment now, so the visit counts;
 * only for someone who may book appointments).
 */
export function CheckInModal({
  open,
  board,
  canWalkIn,
  onClose,
  onCheckedIn,
}: {
  open: boolean;
  board: FloorBoard;
  canWalkIn: boolean;
  onClose: () => void;
  onCheckedIn: () => void;
}) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>("appointments");
  const [busy, setBusy] = useState<string | null>(null);
  const [patient, setPatient] = useState<PatientOption | null>(null);
  const [doctorId, setDoctorId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setTab(board.expected.length || !canWalkIn ? "appointments" : "walk-in");
    setPatient(null);
    setReason("");
    setError("");
    setDoctorId(board.staff.dentists[0]?.id ?? "");
    // Reset only when the dialog opens, not on every board refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const run = async (key: string, body: Parameters<typeof checkInPatient>[0], name: string) => {
    setBusy(key);
    setError("");
    try {
      await checkInPatient(body);
      toast.success(t("deskFloor.checkedIn").replace("{name}", name));
      onCheckedIn();
      if (key === "walk-in") onClose();
    } catch (err) {
      setError(errorText(err, t("deskFloor.checkInFailed")));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title={t("deskFloor.checkIn")}
      description={t("deskFloor.checkInHelp")}
      maxWidth="max-w-lg"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={!!busy}>
            {t("common.close")}
          </Button>
          {tab === "walk-in" && (
            <Button
              disabled={!patient || !doctorId || !!busy}
              onClick={() =>
                patient &&
                run(
                  "walk-in",
                  {
                    patient_id: patient.id,
                    doctor_id: Number(doctorId),
                    reason: reason.trim() || undefined,
                    branch_id: Number(board.branch_id),
                  },
                  patient.name,
                )
              }
            >
              {busy === "walk-in" ? t("deskFloor.checkingIn") : t("deskFloor.checkInWalkIn")}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <div role="tablist" className="flex gap-1 rounded-lg bg-ink-100 p-1">
          {(
            [
              ["appointments", t("deskFloor.todaysAppointments").replace("{n}", String(board.expected.length))],
              ...(canWalkIn ? ([["walk-in", t("deskFloor.walkIn")]] as const) : []),
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={cn(
                "flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                tab === value ? "bg-white text-ink-900 ring-1 ring-ink-200" : "text-ink-500 hover:text-ink-900",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "appointments" &&
          (board.expected.length === 0 ? (
            <p className="rounded-lg bg-ink-50 px-4 py-6 text-center text-sm text-ink-500">
              {t("deskFloor.allCheckedIn")}
              {canWalkIn ? ` ${t("deskFloor.useWalkIn")}` : ""}
            </p>
          ) : (
            <ul className="divide-y divide-ink-100 rounded-lg border border-ink-100">
              {board.expected.map((a) => (
                <li key={a.appointment_id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink-900">
                      <span className="tabular-nums text-ink-500">{a.start}</span> {a.patient_name}
                    </span>
                    <span className="block truncate text-xs text-ink-500">
                      {[a.reason, a.doctor_name].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <Button
                    size="sm"
                    onClick={() => run(a.appointment_id, { appointment_id: Number(a.appointment_id) }, a.patient_name)}
                    disabled={!!busy}
                  >
                    {busy === a.appointment_id ? "…" : t("deskFloor.checkIn")}
                  </Button>
                </li>
              ))}
            </ul>
          ))}

        {tab === "walk-in" && (
          <>
            <FormField label={t("apptAdd.patient")} required>
              <PatientPicker value={patient} onChange={setPatient} autoFocus />
            </FormField>
            <FormField label={t("deskFloor.dentist")} required>
              <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className={inputClass}>
                {board.staff.dentists.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={t("apptAdd.reason")} hint={t("deskFloor.walkInReasonHint")}>
              <input
                type="text"
                value={reason}
                maxLength={200}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t("deskFloor.walkInReasonPlaceholder")}
                className={inputClass}
              />
            </FormField>
          </>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-brick-50 px-3.5 py-2.5 text-sm text-brick-700">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
