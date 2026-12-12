import { ENDPOINTS } from "@/lib/api/endpoints";
import { json, request } from "@/lib/api/request";
import type { RoomKind } from "@/lib/api/rooms";

/*
 * The rooms board: patients moving through the clinic, room to room, with
 * their dentist and assistant (/api/floor). Seeing it needs
 * appointments:read; checking in, moving and finishing need appointments:edit.
 */

export interface VisitStep {
  id: string;
  /** null: the waiting area. */
  room_id: string | null;
  room_name: string | null;
  room_kind: RoomKind | null;
  doctor_id: string | null;
  doctor_name: string | null;
  assistant_id: string | null;
  assistant_name: string | null;
  started_at: string;
  /** null: where the patient is now. */
  ended_at: string | null;
}

export type VisitStatus = "waiting" | "in_room" | "done" | "left";

export interface BoardVisit {
  id: string;
  status: VisitStatus;
  walk_in: boolean;
  checked_in_at: string;
  finished_at: string | null;
  patient: { id: string; name: string; phone: string };
  appointment: {
    id: string;
    date: string;
    /** HH:MM */
    start: string;
    end: string;
    reason: string;
    status: string;
    doctor_id: string;
    doctor_name: string;
  };
  steps: VisitStep[];
}

export interface ExpectedAppointment {
  appointment_id: string;
  patient_id: string;
  patient_name: string;
  start: string;
  end: string;
  reason: string;
  status: string;
  doctor_id: string;
  doctor_name: string;
}

export interface FloorBoard {
  branch_id: string;
  /** YYYY-MM-DD, the clinic's today. */
  date: string;
  /** Shown rooms in order, and a hidden one (is_active false) while a patient is still in it. */
  rooms: { id: string; name: string; kind: RoomKind; is_active: boolean }[];
  visits: BoardVisit[];
  expected: ExpectedAppointment[];
  staff: {
    dentists: { id: string; name: string }[];
    assistants: { id: string; name: string; role: string }[];
  };
}

export const fetchFloor = (branchId?: string) =>
  request<FloorBoard>(`${ENDPOINTS.FLOOR.BOARD}${branchId ? `?branch_id=${branchId}` : ""}`);

export interface CheckInBody {
  appointment_id?: number;
  patient_id?: number;
  doctor_id?: number;
  reason?: string;
  branch_id?: number;
}

export const checkInPatient = (body: CheckInBody) => request<BoardVisit>(ENDPOINTS.FLOOR.CHECK_IN, json("POST", body));

export interface MoveBody {
  room_id: number | null;
  doctor_id?: number;
  assistant_id?: number | null;
  force?: boolean;
}

export const moveVisit = (id: string, body: MoveBody) => request<BoardVisit>(ENDPOINTS.FLOOR.MOVE(id), json("POST", body));

export const finishVisit = (id: string) => request<BoardVisit>(ENDPOINTS.FLOOR.FINISH(id), json("POST"));

export const leaveVisit = (id: string, note?: string) =>
  request<BoardVisit>(ENDPOINTS.FLOOR.LEAVE(id), json("POST", { note: note || undefined }));
