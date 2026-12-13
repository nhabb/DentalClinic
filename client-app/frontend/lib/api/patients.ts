import { apiFetch } from "@/lib/api/client";
import { json, request } from "@/lib/api/request";

const PAGE_SIZE = 100;
/** Upper bound on pages, so a misbehaving answer cannot loop forever. */
const MAX_PAGES = 100;

/**
 * Every patient profile of the clinic. GET /api/patients answers one page
 * (twenty by default), and the lists and pickers that used it as-is only
 * ever reached the first twenty patients: everyone else could not be found,
 * billed or booked. Pages are fetched until `meta.total` is reached.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchAllPatients(): Promise<any[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const all: any[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await apiFetch(`/api/patients?page=${page}&limit=${PAGE_SIZE}`);
    if (!res.ok) throw new Error(`Could not load patients (${res.status})`);
    const json = await res.json();
    const rows = Array.isArray(json) ? json : (json.data ?? []);
    all.push(...rows);
    const total = Array.isArray(json) ? rows.length : Number(json.meta?.total ?? all.length);
    if (rows.length < PAGE_SIZE || all.length >= total) break;
  }
  return all;
}

/** What booking needs to know about someone new: their name and a number to reach them. */
export interface QuickPatientInput {
  first_name: string;
  last_name: string;
  phone: string;
}

/**
 * Adds a patient with only a name and phone, so they can be booked before
 * they come in; the rest of the file is filled in at their first visit.
 * Answers the new patient profile (its `id` is what appointments take).
 */
export const createQuickPatient = (input: QuickPatientInput) =>
  request<{ id: number | string }>("/api/patients", json("POST", input));
