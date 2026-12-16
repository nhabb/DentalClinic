import { useCallback } from "react";
import type { IconType } from "react-icons";
import { FaComments, FaCouch, FaDoorOpen, FaTooth, FaXRay } from "react-icons/fa";
import { useTranslation } from "@/lib/i18n";
import type { RoomKind } from "@/lib/api/rooms";
import type { VisitStatus } from "@/lib/api/floor";

/* The words and marks of the rooms board, in one place. Words are i18n keys, for t(). */

export const ROOM_KIND_ICON: Record<RoomKind, IconType> = {
  treatment: FaTooth,
  xray: FaXRay,
  consultation: FaComments,
  other: FaDoorOpen,
};

export const WAITING_ICON = FaCouch;
export const WAITING_WORD = "deskFloor.waiting";

export const VISIT_STATUS_WORD: Record<VisitStatus, string> = {
  waiting: "deskFloor.status.waiting",
  in_room: "deskFloor.status.in_room",
  done: "deskFloor.status.done",
  left: "deskFloor.status.left",
};

/** Status chips from the theme scales, so they follow dark mode and the accent. */
export const VISIT_STATUS_TONE: Record<VisitStatus, string> = {
  waiting: "bg-honey-50 text-honey-800 ring-honey-200",
  in_room: "bg-brand-50 text-brand-700 ring-brand-200",
  done: "bg-leaf-50 text-leaf-800 ring-leaf-200",
  left: "bg-ink-100 text-ink-600 ring-ink-200",
};

/** durationWords of lib/floor/flow in the page's language: "8 min", "1 h 05". */
export function useDurationWords(): (minutes: number) => string {
  const { t } = useTranslation();
  return useCallback(
    (minutes: number) =>
      minutes < 60
        ? `${minutes} ${t("units.min")}`
        : `${Math.floor(minutes / 60)} ${t("units.h")} ${String(minutes % 60).padStart(2, "0")}`,
    [t],
  );
}
