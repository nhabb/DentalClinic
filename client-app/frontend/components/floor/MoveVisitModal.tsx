"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FaExclamationTriangle } from "react-icons/fa";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { FormField, inputClass } from "@/components/ui/FormField";
import { ApiError, errorText } from "@/lib/api/request";
import { useTranslation } from "@/lib/i18n";
import { moveVisit, type BoardVisit, type FloorBoard } from "@/lib/api/floor";
import { currentStep, lastStaffIn } from "@/lib/floor/flow";
import { WAITING_WORD } from "@/components/floor/floor-words";

/** Where a patient is being moved: a room id, "" for the waiting area, or undefined to choose. */
export interface PendingMove {
  visit: BoardVisit;
  roomId?: string;
}

/**
 * Moves a patient: to a room, with the dentist and assistant there, or back
 * to the waiting area. The dentist and assistant start as whoever was last in
 * that room today, else who is with the patient now. A room someone is in
 * says who and since when, and moves in only on "Move anyway".
 */
export function MoveVisitModal({
  pending,
  board,
  onClose,
  onMoved,
}: {
  pending: PendingMove | null;
  board: FloorBoard;
  onClose: () => void;
  onMoved: () => void;
}) {
  const { t } = useTranslation();
  const [roomId, setRoomId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [assistantId, setAssistantId] = useState("");
  const [busyNote, setBusyNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const visit = pending?.visit;

  // Who to suggest for a room: the last staff there today, else who is with the patient now.
  const suggest = (room: string) => {
    if (!visit) return;
    const now = currentStep(visit);
    const last = room ? lastStaffIn(room, board.visits) : { doctorId: null, assistantId: null };
    setDoctorId(last.doctorId ?? now?.doctor_id ?? visit.appointment.doctor_id ?? "");
    setAssistantId(last.assistantId ?? now?.assistant_id ?? "");
  };

  useEffect(() => {
    if (!pending) return;
    const now = currentStep(pending.visit);
    const start = pending.roomId ?? (now?.room_id ? "" : (board.rooms.find((r) => r.is_active)?.id ?? ""));
    setRoomId(start);
    setBusyNote("");
    setError("");
    suggest(start);
    // suggest reads the same pending visit and board.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  if (!pending || !visit) return null;
  const toWaiting = roomId === "";
  const roomName = toWaiting ? t(WAITING_WORD) : (board.rooms.find((r) => r.id === roomId)?.name ?? t("deskFloor.theRoom"));

  const submit = async (force = false) => {
    setSaving(true);
    setError("");
    try {
      await moveVisit(visit.id, {
        room_id: toWaiting ? null : Number(roomId),
        ...(toWaiting ? {} : { doctor_id: doctorId ? Number(doctorId) : undefined }),
        ...(toWaiting ? {} : { assistant_id: assistantId ? Number(assistantId) : null }),
        force,
      });
      toast.success([visit.patient.name, roomName].join(" → "));
      onMoved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.code === "room_busy") setBusyNote(err.message);
      else setError(errorText(err, t("deskFloor.moveFailedReload")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={() => !saving && onClose()}
      title={t("deskFloor.moveName").replace("{name}", visit.patient.name)}
      description={visit.appointment.reason || t("deskFloor.appointmentAt").replace("{time}", visit.appointment.start)}
      maxWidth="max-w-md"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            {t("common.cancel")}
          </Button>
          {busyNote ? (
            <Button variant="destructive" onClick={() => submit(true)} disabled={saving}>
              {t("deskFloor.moveAnyway")}
            </Button>
          ) : (
            <Button onClick={() => submit(false)} disabled={saving || (!toWaiting && !doctorId)}>
              {saving ? t("apptMove.moving") : toWaiting ? t("deskFloor.backToWaiting") : t("deskFloor.moveTo").replace("{room}", roomName)}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <FormField label={t("apptMove.to")}>
          <select
            value={roomId}
            onChange={(e) => {
              setRoomId(e.target.value);
              setBusyNote("");
              suggest(e.target.value);
            }}
            className={inputClass}
          >
            <option value="">{t(WAITING_WORD)}</option>
            {/* A hidden room takes nobody new. */}
            {board.rooms
              .filter((r) => r.is_active)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
          </select>
        </FormField>

        {!toWaiting && (
          <>
            <FormField label={t("deskFloor.dentist")} required>
              <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className={inputClass}>
                <option value="">{t("deskFloor.choose")}</option>
                {board.staff.dentists.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={t("deskFloor.assistant")}>
              <select value={assistantId} onChange={(e) => setAssistantId(e.target.value)} className={inputClass}>
                <option value="">{t("deskFloor.noAssistant")}</option>
                {board.staff.assistants.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </FormField>
          </>
        )}

        {busyNote && (
          <p role="alert" className="flex items-start gap-2 rounded-lg bg-honey-50 px-3.5 py-2.5 text-sm text-honey-900">
            <FaExclamationTriangle className="mt-0.5 shrink-0 text-honey-600" />
            <span>{t("deskFloor.busyAsk").replace("{note}", busyNote).replace("{name}", visit.patient.name)}</span>
          </p>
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
