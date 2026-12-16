"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FaArrowRight, FaCheckDouble, FaFolderOpen, FaSignOutAlt } from "react-icons/fa";
import { Drawer } from "@/components/ui/Drawer";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/FormField";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import { useTranslation } from "@/lib/i18n";
import { finishVisit, leaveVisit, type BoardVisit } from "@/lib/api/floor";
import { clock, isOpenVisit, minutesBetween } from "@/lib/floor/flow";
import {
  ROOM_KIND_ICON,
  VISIT_STATUS_TONE,
  VISIT_STATUS_WORD,
  WAITING_ICON,
  WAITING_WORD,
  useDurationWords,
} from "@/components/floor/floor-words";

/**
 * One visit, step by step: where the patient was, with whom, from when to
 * when. While it lasts it can be moved, finished (today's appointment
 * becomes done) or closed as "left without finishing".
 */
export function VisitDrawer({
  visit,
  canEdit,
  onClose,
  onMove,
  onChanged,
}: {
  visit: BoardVisit | null;
  canEdit: boolean;
  onClose: () => void;
  onMove: (visit: BoardVisit) => void;
  onChanged: () => void;
}) {
  const { t } = useTranslation();
  const durationWords = useDurationWords();
  const [busy, setBusy] = useState<"finish" | "leave" | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [note, setNote] = useState("");

  // Another visit opened: nothing typed for the last one carries over.
  const visitId = visit?.id;
  useEffect(() => {
    setLeaving(false);
    setNote("");
  }, [visitId]);

  if (!visit) return null;
  const open = isOpenVisit(visit);

  const act = async (kind: "finish" | "leave") => {
    setBusy(kind);
    try {
      if (kind === "finish") {
        await finishVisit(visit.id);
        toast.success(t("deskFloor.finished").replace("{name}", visit.patient.name));
      } else {
        await leaveVisit(visit.id, note.trim());
        toast.success(t("deskFloor.leftToast").replace("{name}", visit.patient.name));
      }
      setLeaving(false);
      setNote("");
      onChanged();
      onClose();
    } catch (err) {
      toast.error(errorText(err, t("apptDialog.failed")));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Drawer
      isOpen
      onClose={() => !busy && onClose()}
      title={visit.patient.name}
      description={[
        t("deskFloor.appointmentRange").replace("{start}", visit.appointment.start).replace("{end}", visit.appointment.end),
        visit.appointment.reason,
        visit.walk_in ? t("deskFloor.walkInTag") : "",
      ]
        .filter(Boolean)
        .join(" · ")}
      maxWidth="max-w-md"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/admin/patients?patient=${visit.patient.id}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline"
          >
            <FaFolderOpen /> {t("apptDialog.patientFile")}
          </Link>
          {open && canEdit && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => onMove(visit)} disabled={!!busy}>
                <FaArrowRight /> {t("apptDialog.move")}
              </Button>
              <Button size="sm" onClick={() => act("finish")} disabled={!!busy}>
                <FaCheckDouble /> {busy === "finish" ? t("deskFloor.finishing") : t("deskFloor.finishVisit")}
              </Button>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-5">
        <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1", VISIT_STATUS_TONE[visit.status])}>
          {t(VISIT_STATUS_WORD[visit.status])}
        </span>

        <ol className="relative space-y-4 border-s border-ink-200 ps-5">
          <li className="relative">
            <span className="absolute -start-[25px] top-1 h-2.5 w-2.5 rounded-full bg-ink-300" />
            <p className="text-xs text-ink-500">{clock(visit.checked_in_at)}</p>
            <p className="text-sm font-medium text-ink-800">{t("deskFloor.checkedInStep")}</p>
          </li>
          {visit.steps.map((s) => {
            const Icon = s.room_kind ? ROOM_KIND_ICON[s.room_kind] : WAITING_ICON;
            const now = s.ended_at === null && open;
            return (
              <li key={s.id} className="relative">
                <span
                  className={cn(
                    "absolute -start-[25px] top-1 h-2.5 w-2.5 rounded-full",
                    now ? "bg-brand-500 ring-4 ring-brand-500/20" : "bg-ink-400",
                  )}
                />
                <p className="text-xs tabular-nums text-ink-500">
                  {clock(s.started_at)}
                  {s.ended_at ? `–${clock(s.ended_at)}` : now ? ` – ${t("deskFloor.now")}` : ""} ·{" "}
                  {durationWords(minutesBetween(s.started_at, s.ended_at))}
                </p>
                <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                  <Icon className="shrink-0 text-ink-400" /> {s.room_name ?? t(WAITING_WORD)}
                </p>
                {(s.doctor_name || s.assistant_name) && (
                  <p className="text-xs text-ink-600">{[s.doctor_name, s.assistant_name].filter(Boolean).join(" + ")}</p>
                )}
              </li>
            );
          })}
          {visit.finished_at && (
            <li className="relative">
              <span className="absolute -start-[25px] top-1 h-2.5 w-2.5 rounded-full bg-leaf-500" />
              <p className="text-xs text-ink-500">{clock(visit.finished_at)}</p>
              <p className="text-sm font-medium text-ink-800">
                {t(visit.status === "done" ? "deskFloor.doneInClinic" : "deskFloor.leftInClinic").replace(
                  "{duration}",
                  durationWords(minutesBetween(visit.checked_in_at, visit.finished_at)),
                )}
              </p>
            </li>
          )}
        </ol>

        {open && canEdit && (
          <div className="rounded-lg border border-ink-100 p-3">
            {leaving ? (
              <div className="space-y-2">
                <input
                  type="text"
                  value={note}
                  maxLength={300}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t("deskFloor.whyLeft")}
                  className={inputClass}
                />
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setLeaving(false)} disabled={!!busy}>
                    {t("common.back")}
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => act("leave")} disabled={!!busy}>
                    {busy === "leave" ? t("common.saving") : t("deskFloor.theyLeft")}
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLeaving(true)}
                className="inline-flex items-center gap-2 text-sm text-ink-600 hover:text-brick-700"
              >
                <FaSignOutAlt /> {t(VISIT_STATUS_WORD.left)}
              </button>
            )}
          </div>
        )}
      </div>
    </Drawer>
  );
}
