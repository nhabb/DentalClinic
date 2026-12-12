import type { IconType } from "react-icons";
import { FaComments, FaCouch, FaDoorOpen, FaTooth, FaXRay } from "react-icons/fa";
import type { RoomKind } from "@/lib/api/rooms";
import type { VisitStatus } from "@/lib/api/floor";

/* The words and marks of the rooms board, in one place. */

export const ROOM_KIND_ICON: Record<RoomKind, IconType> = {
  treatment: FaTooth,
  xray: FaXRay,
  consultation: FaComments,
  other: FaDoorOpen,
};

export const WAITING_ICON = FaCouch;
export const WAITING_WORD = "Waiting";

export const VISIT_STATUS_WORD: Record<VisitStatus, string> = {
  waiting: "Waiting",
  in_room: "In a room",
  done: "Done",
  left: "Left without finishing",
};

/** Status chips from the theme scales, so they follow dark mode and the accent. */
export const VISIT_STATUS_TONE: Record<VisitStatus, string> = {
  waiting: "bg-honey-50 text-honey-800 ring-honey-200",
  in_room: "bg-brand-50 text-brand-700 ring-brand-200",
  done: "bg-leaf-50 text-leaf-800 ring-leaf-200",
  left: "bg-ink-100 text-ink-600 ring-ink-200",
};
