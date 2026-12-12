import { postponeAppointment } from "@/lib/api/appointments";
import { errorText } from "@/lib/api/request";

/** "HH:MM" of a slot time; the API stores time-of-day as a UTC instant. */
export function slotHHMM(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

export interface RescheduleRequest {
  appointmentId: number;
  /** YYYY-MM-DD and HH:MM of the new time. */
  date: string;
  time: string;
  /** Another doctor for the new time; the same one when left out. */
  doctorId?: number;
}

export type RescheduleResult = { ok: true } | { ok: false; message: string };

/**
 * Moves an appointment to a new time in one step on the server
 * (`POST /appointments/:id/postpone`): the appointment stays, as postponed,
 * pointing at a new confirmed one, and keeps its length. It used to be three
 * calls from the browser (open a slot, book it, cancel the old one with the
 * note "Postponed"), which could stop half way and read as a cancellation.
 */
export async function reschedule(req: RescheduleRequest): Promise<RescheduleResult> {
  try {
    await postponeAppointment(req.appointmentId, {
      appointment_date: req.date,
      start_time: req.time,
      doctor_id: req.doctorId,
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, message: errorText(err, "Could not move the appointment; it is unchanged.") };
  }
}
