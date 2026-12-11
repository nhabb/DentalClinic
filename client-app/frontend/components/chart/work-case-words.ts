import type {
  ConsultationDirection,
  ConsultationStatus,
  LabCaseStatus,
  LabMaterial,
  LabWorkType,
} from "@/lib/api/work-case";

/*
 * The words of the chart's "Team & lab" section: who did a piece of work and
 * the lab's part in it. Staff only. There is no word for a cost or a fee on
 * purpose: the clinic records what labs and outside doctors charge as
 * expenses, never on the chart.
 */

export const DIRECTION_WORD: Record<ConsultationDirection, string> = {
  visiting: "Treated the patient here",
  referred_out: "We sent the patient to them",
  referred_in: "They sent the patient to us",
};

export const CONSULTATION_STATUS_WORD: Record<ConsultationStatus, string> = {
  requested: "Requested",
  scheduled: "Scheduled",
  completed: "Done",
  cancelled: "Cancelled",
};

export const WORK_TYPE_WORD: Record<LabWorkType, string> = {
  crown: "Crown",
  bridge: "Bridge",
  denture: "Denture",
  implant: "Implant part",
  aligner: "Aligner",
  retainer: "Retainer",
  veneer: "Veneer",
  other: "Other",
};

export const MATERIAL_WORD: Record<LabMaterial, string> = {
  zirconia: "Zirconia",
  emax: "e.max",
  pfm: "PFM (porcelain on metal)",
  full_metal: "Full metal",
  acrylic: "Acrylic",
  composite: "Composite",
  ceramic: "Ceramic",
  flexible: "Flexible",
  other: "Other",
};

export const LAB_STATUS_WORD: Record<LabCaseStatus, string> = {
  ordered: "Ordered",
  sent: "At the lab",
  received: "Back from the lab",
  fitted: "Fitted",
  cancelled: "Cancelled",
};

/** A lab case's next step, as the button that takes it. */
export const NEXT_LAB_STEP: Partial<Record<LabCaseStatus, { status: LabCaseStatus; label: string }>> = {
  ordered: { status: "sent", label: "Mark sent to lab" },
  sent: { status: "received", label: "Mark back from lab" },
  received: { status: "fitted", label: "Mark fitted" },
};

/** The lab work a chart procedure most likely needs; the form lets the doctor change it. */
export function workTypeFor(procedure: string): LabWorkType {
  const p = procedure.toLowerCase();
  const match = (["crown", "bridge", "implant", "veneer", "denture", "aligner", "retainer"] as const).find((w) =>
    p.includes(w),
  );
  if (match) return match;
  return p.includes("orthodont") ? "aligner" : "other";
}

export const LAB_FILE_HINT =
  "Scans (STL, PLY, OBJ, 3MF, DCM), photos, PDFs or zip files, up to 50 MB each.";

export const STAFF_ONLY_NOTE =
  "Staff only: never shown to the patient. What labs and outside doctors charge goes on the Expenses page.";
