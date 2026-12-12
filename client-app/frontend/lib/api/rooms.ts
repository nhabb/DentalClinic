import { ENDPOINTS } from "@/lib/api/endpoints";
import { json, request } from "@/lib/api/request";

/* The clinic's rooms, per branch (Settings → Lists → Rooms; the rooms board reads them). */

export type RoomKind = "treatment" | "xray" | "consultation" | "other";

export interface Room {
  id: string;
  branch_id: string;
  name: string;
  kind: RoomKind;
  sort_order: number;
  /** false = hidden: not on the board; past visits keep it. */
  is_active: boolean;
}

export const ROOM_KIND_WORD: Record<RoomKind, string> = {
  treatment: "Treatment room",
  xray: "X-ray",
  consultation: "Consultation",
  other: "Other",
};

export const fetchRooms = (branchId?: string, includeHidden = false) => {
  const q = new URLSearchParams();
  if (branchId) q.set("branch_id", branchId);
  if (includeHidden) q.set("include_hidden", "true");
  return request<Room[]>(`${ENDPOINTS.ROOMS.LIST}${q.size ? `?${q}` : ""}`);
};

export const addRoom = (body: { name: string; kind: RoomKind; branch_id?: number }) =>
  request<Room>(ENDPOINTS.ROOMS.LIST, json("POST", body));

export const updateRoom = (id: string, body: { name?: string; kind?: RoomKind; is_active?: boolean }) =>
  request<Room>(ENDPOINTS.ROOMS.ONE(id), json("PATCH", body));

export const reorderRooms = (branchId: number, ids: string[]) =>
  request<Room[]>(ENDPOINTS.ROOMS.ORDER, json("PUT", { branch_id: branchId, ids }));

export const deleteRoom = (id: string) => request<{ removed: true }>(ENDPOINTS.ROOMS.ONE(id), json("DELETE"));
