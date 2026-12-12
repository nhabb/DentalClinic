import { json, request } from "./request";
import { ENDPOINTS } from "./endpoints";
import { supabase } from "@/lib/supabase/client";

/*
 * Who did a piece of work on the chart, and the lab's part in it: staff only.
 *
 * - Clinic doctors who helped: /api/patient-work/helpers (records:read),
 *   /api/patient-work/records/:id/helpers (records:edit).
 * - Outside doctors: /api/consultations (specialists:*), linked by record_id.
 * - Lab cases: /api/lab-orders (lab:*), linked by record_id.
 *
 * - Lab case files: /api/lab-orders/:id/files (lab:read, lab:edit). The bytes
 *   go straight between the browser and the private Storage bucket, through
 *   links the API signs: a scan is bigger than the API accepts in one request.
 *
 * No cost or fee is ever sent from here: the clinic records what it pays labs
 * and outside doctors as expenses. The API also empties cost and fee for
 * anyone without pricing:read, and patients reach none of these routes.
 */

/** A page of a list route: `{ data, meta }`. */
interface Page<T> {
  data: T[];
}

/** A member of the clinic's staff, as the "who helped" picker shows them. */
export interface TeamMember {
  user_id: string;
  /** "Dr. …" for doctors and the admin, the plain name otherwise. */
  name: string;
  /** The role key: doctor, assistant, a custom role… */
  role: string;
  /** The clinic's name for that role. */
  role_name: string;
}

/** A doctor or assistant of the clinic listed on a piece of work. */
export interface HelpingDoctor extends TeamMember {
  record_id: string;
}

export const CONSULTATION_DIRECTIONS = ["referred_out", "referred_in", "visiting"] as const;
export type ConsultationDirection = (typeof CONSULTATION_DIRECTIONS)[number];
export const CONSULTATION_STATUSES = ["requested", "scheduled", "completed", "cancelled"] as const;
export type ConsultationStatus = (typeof CONSULTATION_STATUSES)[number];

export interface Specialist {
  id: string;
  name: string;
  specialty: string | null;
  clinic_name?: string | null;
  phone?: string | null;
  is_active?: boolean;
}

export interface Consultation {
  id: string;
  record_id: string | null;
  specialist: { id: string; name: string; specialty: string | null } | null;
  direction: ConsultationDirection;
  status: ConsultationStatus;
  consultation_date: string | null;
  reason: string;
  outcome: string | null;
}

// A lab case's work type and material are keys of the clinic's lists
// (Settings, Lists): lib/api/clinic-lists.ts.
/** A lab case walks ordered → sent → received → fitted; cancelled stops it. */
export type LabCaseStatus = "ordered" | "sent" | "received" | "fitted" | "cancelled";

/** A file kept with a lab case: a scan, a photo, a PDF or a zip. */
export interface LabFile {
  id: string;
  file_name: string;
  mime_type: string | null;
  size_bytes: string | number;
  created_at: string;
}

/** What a lab case keeps, by extension (browsers send no useful type for 3D files). Mirrors the API. */
export const LAB_FILE_EXTENSIONS = {
  scan: ["stl", "ply", "obj", "3mf", "dcm"],
  photo: ["jpg", "jpeg", "png", "webp", "heic"],
  document: ["pdf"],
  archive: ["zip"],
} as const;
export type LabFileKind = keyof typeof LAB_FILE_EXTENSIONS;
export const LAB_FILE_MAX_BYTES = 50 * 1024 * 1024;
/** For an <input type="file" accept>. */
export const LAB_FILE_ACCEPT = Object.values(LAB_FILE_EXTENSIONS)
  .flat()
  .map((e) => `.${e}`)
  .join(",");

export function labFileKind(fileName: string): LabFileKind | null {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  const kind = (Object.keys(LAB_FILE_EXTENSIONS) as LabFileKind[]).find((k) =>
    (LAB_FILE_EXTENSIONS[k] as readonly string[]).includes(ext),
  );
  return kind ?? null;
}

export interface Lab {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  contact_person?: string | null;
  turnaround_days: number | null;
  is_active?: boolean;
}

export interface LabCase {
  id: string;
  record_id: string | null;
  lab: { id: string; name: string; phone: string | null } | null;
  work_type: string;
  material: string | null;
  shade: string | null;
  units: number | null;
  tooth_numbers: string | null;
  status: LabCaseStatus;
  sent_at: string | null;
  due_at: string | null;
  received_at: string | null;
  fitted_at: string | null;
  description: string | null;
  files?: LabFile[];
}

// ── Clinic doctors who helped ───────────────────────────────────────────────

export const fetchHelpingDoctors = (patientId: number) =>
  request<HelpingDoctor[]>(`/api/patient-work/helpers/${patientId}`);

export const addHelpingDoctor = (recordId: number, userId: string) =>
  request<HelpingDoctor>(`/api/patient-work/records/${recordId}/helpers`, json("POST", { user_id: Number(userId) }));

export const removeHelpingDoctor = (recordId: number, userId: string) =>
  request<{ removed: true }>(`/api/patient-work/records/${recordId}/helpers/${userId}`, json("DELETE"));

/** The clinic's active staff who can be listed on work: doctors, then assistants, then the rest. */
export const fetchTeam = () => request<TeamMember[]>("/api/patient-work/team");

// ── Outside doctors ─────────────────────────────────────────────────────────

export const fetchConsultations = async (patientId: number) =>
  (await request<Page<Consultation>>(`/api/consultations?patient_id=${patientId}&limit=100`)).data;

export const fetchSpecialists = async () => (await request<Page<Specialist>>("/api/specialists?limit=100")).data;

export const createSpecialist = (body: { name: string; specialty: string; clinic_name?: string; phone?: string }) =>
  request<Specialist>("/api/specialists", json("POST", body));

/** Edits an outside doctor (specialists:edit); is_active false hides them from new work. */
export const updateSpecialist = (id: string, body: Partial<Omit<Specialist, "id">>) =>
  request<Specialist>(`/api/specialists/${id}`, json("PATCH", body));

/** Deletes an outside doctor with no consultations; one with history is refused (hide them instead). */
export const deleteSpecialist = (id: string) => request<unknown>(`/api/specialists/${id}`, json("DELETE"));

export const createConsultation = (body: {
  patient_id: number;
  specialist_id: number;
  record_id: number;
  direction: ConsultationDirection;
  status: ConsultationStatus;
  consultation_date?: string;
  reason: string;
}) => request<Consultation>("/api/consultations", json("POST", body));

export const updateConsultation = (id: string, body: { status?: ConsultationStatus; outcome?: string }) =>
  request<Consultation>(`/api/consultations/${id}`, json("PATCH", body));

export const deleteConsultation = (id: string) => request<unknown>(`/api/consultations/${id}`, json("DELETE"));

// ── Lab cases ───────────────────────────────────────────────────────────────

export const fetchLabCases = async (patientId: number) =>
  (await request<Page<LabCase>>(`/api/lab-orders?patient_id=${patientId}&limit=100`)).data;

export const fetchLabs = async () => (await request<Page<Lab>>("/api/labs?limit=100")).data;

export const createLab = (body: {
  name: string;
  phone?: string;
  email?: string;
  contact_person?: string;
  turnaround_days?: number;
}) =>
  request<Lab>("/api/labs", json("POST", body));

/** Edits a lab (lab:edit); is_active false hides it from new lab cases. */
export const updateLab = (id: string, body: Partial<Omit<Lab, "id">>) =>
  request<Lab>(`/api/labs/${id}`, json("PATCH", body));

/** Deletes a lab with no cases; one with history is refused (hide it instead). */
export const deleteLab = (id: string) => request<unknown>(`/api/labs/${id}`, json("DELETE"));

export const createLabCase = (body: {
  patient_id: number;
  lab_id: number;
  record_id: number;
  work_type: string;
  material?: string;
  shade?: string;
  units?: number;
  tooth_numbers?: string;
  due_at?: string;
  description?: string;
}) => request<LabCase>("/api/lab-orders", json("POST", body));

export const updateLabCase = (id: string, body: { status: LabCaseStatus }) =>
  request<LabCase>(`/api/lab-orders/${id}`, json("PATCH", body));

export const deleteLabCase = (id: string) => request<unknown>(`/api/lab-orders/${id}`, json("DELETE"));

// ── Lab case files ──────────────────────────────────────────────────────────

/**
 * Uploads one file to a lab case: the API signs a one-time link into the
 * private bucket, the browser sends the bytes there, and the API keeps the
 * file once Storage has it.
 */
export async function uploadLabFile(labCaseId: string, file: File): Promise<LabFile> {
  const link = await request<{ bucket: string; path: string; token: string }>(
    `/api/lab-orders/${labCaseId}/files/upload-url`,
    json("POST", { file_name: file.name, size_bytes: file.size }),
  );
  const { error } = await supabase.storage
    .from(link.bucket)
    .uploadToSignedUrl(link.path, link.token, file, { contentType: file.type || "application/octet-stream" });
  if (error) throw new Error(`Upload of ${file.name} failed: ${error.message}`);
  return request<LabFile>(`/api/lab-orders/${labCaseId}/files`, json("POST", { path: link.path, file_name: file.name }));
}

/** Downloads a lab case file through a link the API signs for a few minutes. */
export async function downloadLabFile(labCaseId: string, file: LabFile): Promise<void> {
  const { url } = await request<{ url: string }>(`/api/lab-orders/${labCaseId}/files/${file.id}/download`);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.file_name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// ── Sending a case to its lab ───────────────────────────────────────────────

/** What the lab would receive, and whether it can be reached by email and WhatsApp. */
export interface LabSendPreview {
  subject: string;
  text: string;
  email: string | null;
  /** The lab's number as WhatsApp dials it. */
  phone: string | null;
  files: number;
}

export const previewLabSend = (labCaseId: string, note: string) =>
  request<LabSendPreview>(ENDPOINTS.WORK_CASE.LAB_SEND_PREVIEW(labCaseId), json("POST", { note }));

/**
 * Sends the case: an email from the clinic now, or a WhatsApp link to open on
 * the lab's number with the message typed in. The patient goes by initials,
 * files as links valid 7 days; mark_sent moves an ordered case to sent.
 */
export const sendLabCase = (
  labCaseId: string,
  body: { channel: "email" | "whatsapp"; note: string; mark_sent: boolean },
) =>
  request<{ channel: "email" | "whatsapp"; to: string; url?: string; marked_sent: boolean }>(
    ENDPOINTS.WORK_CASE.LAB_SEND(labCaseId),
    json("POST", body),
  );

export const deleteLabFile = (labCaseId: string, fileId: string) =>
  request<{ removed: true }>(`/api/lab-orders/${labCaseId}/files/${fileId}`, json("DELETE"));
