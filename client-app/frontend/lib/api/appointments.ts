import { ENDPOINTS } from "@/lib/api/endpoints";
import { json, request } from "@/lib/api/request";
import { fetchTeam } from "@/lib/api/work-case";

/* Appointment calls shared by the calendar, the patient file and the details dialog. */

export interface DoctorOption {
  id: string;
  name: string;
}

export interface PatientOption {
  id: number;
  name: string;
  phone: string;
  /** Tells apart two patients with the same name and phone. */
  email: string;
}

/** Every appointment between two days (YYYY-MM-DD, inclusive), optionally one doctor's. */
export const fetchAppointmentsBetween = (from: string, to: string, doctorId?: string) =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  request<{ data: any[]; meta: { total: number } }>(
    `${ENDPOINTS.APPOINTMENTS.LIST}?from=${from}&to=${to}&limit=1000${doctorId ? `&doctor_id=${doctorId}` : ""}`,
  );

export interface DirectAppointmentBody {
  patient_id: number;
  doctor_id: number;
  appointment_date: string;
  start_time: string;
  duration_minutes: number;
  /** completed: a visit that already happened. confirmed: an upcoming one. */
  status: "completed" | "confirmed";
  reason?: string;
}

export const createDirectAppointment = (body: DirectAppointmentBody) =>
  request(ENDPOINTS.APPOINTMENTS.CREATE_DIRECT, json("POST", body));

export interface PostponeBody {
  appointment_date: string;
  start_time: string;
  /** Left out: the old length. */
  duration_minutes?: number;
  /** Left out: the same doctor. */
  doctor_id?: number;
  reason?: string;
}

export const postponeAppointment = (id: number, body: PostponeBody) =>
  request(ENDPOINTS.APPOINTMENTS.POSTPONE(id), json("POST", body));

export interface RetimeBody {
  appointment_date: string;
  start_time: string;
  duration_minutes: number;
  /** Left out: the same doctor. */
  doctor_id?: number;
}

/** A new time, length or doctor for the same appointment: a correction, with no postponed record. */
export const retimeAppointment = (id: number, body: RetimeBody) =>
  request(ENDPOINTS.APPOINTMENTS.RETIME(id), json("PATCH", body));

export const confirmAppointment = (id: number) => request(`/api/appointments/${id}/confirm`, json("PATCH"));
export const completeAppointment = (id: number) => request(`/api/appointments/${id}/complete`, json("PATCH"));
export const markNoShow = (id: number) => request(`/api/appointments/${id}/no-show`, json("PATCH"));
/** What "Change status" may set: every status but postponed (that needs a new time). */
export const SETTABLE_STATUSES = ["scheduled", "confirmed", "completed", "no_show", "cancelled"] as const;
export type SettableStatus = (typeof SETTABLE_STATUSES)[number];

/** Gives an appointment to another doctor at the same time, with an optional reason (audited). */
export const changeAppointmentDoctor = (id: number, doctorId: number, reason?: string) =>
  request(`/api/appointments/${id}/doctor`, json("PATCH", { doctor_id: doctorId, ...(reason ? { reason } : {}) }));

/** Sets an appointment's status, with an optional reason (audited; nobody is messaged). */
export const changeAppointmentStatus = (id: number, status: SettableStatus, reason?: string) =>
  request(`/api/appointments/${id}/status`, json("PATCH", { status, ...(reason ? { reason } : {}) }));
export const cancelAppointment = (id: number, reason?: string) =>
  request(`/api/appointments/${id}/cancel`, json("PATCH", { reason: reason || undefined }));

/** Who appointments can be with: the clinic's doctors and its admin; only doctors if the team list is closed to this role. */
export async function loadBookableDoctors(): Promise<DoctorOption[]> {
  try {
    const team = await fetchTeam();
    return team.filter((m) => m.role === "doctor" || m.role === "admin").map((m) => ({ id: m.user_id, name: m.name }));
  } catch {
    const doctors = await request<{ id: string; first_name: string; last_name: string }[]>("/api/users/doctors");
    return doctors.map((d) => ({ id: String(d.id), name: `Dr. ${d.first_name} ${d.last_name}` }));
  }
}

/** Patients matching a name, phone or email, for a picker. */
export async function searchPatients(query: string): Promise<PatientOption[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const res = await request<{ data: any[] }>(`/api/patients?search=${encodeURIComponent(query)}&limit=8`);
  return (res.data ?? []).map((p) => ({
    id: Number(p.id),
    name: p.users ? `${p.users.first_name} ${p.users.last_name}`.trim() : `Patient #${p.id}`,
    phone: p.users?.phone ?? "",
    email: p.users?.email ?? "",
  }));
}
