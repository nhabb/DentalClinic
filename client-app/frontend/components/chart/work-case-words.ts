import type { ConsultationDirection, ConsultationStatus, LabCaseStatus } from "@/lib/api/work-case";

/*
 * The words of the chart's "Team & lab" section: who did a piece of work and
 * the lab's part in it. Staff only. There is no word for a cost or a fee on
 * purpose: the clinic records what labs and outside doctors charge as
 * expenses, never on the chart. Each value is an i18n key (pfWorkCase.*):
 * the screen reads it with t().
 */

export const DIRECTION_KEY: Record<ConsultationDirection, string> = {
  visiting: "pfWorkCase.direction.visiting",
  referred_out: "pfWorkCase.direction.referred_out",
  referred_in: "pfWorkCase.direction.referred_in",
};

export const CONSULTATION_STATUS_KEY: Record<ConsultationStatus, string> = {
  requested: "pfWorkCase.consultStatus.requested",
  scheduled: "pfWorkCase.consultStatus.scheduled",
  completed: "pfWorkCase.consultStatus.completed",
  cancelled: "pfWorkCase.consultStatus.cancelled",
};

export const LAB_STATUS_KEY: Record<LabCaseStatus, string> = {
  ordered: "pfWorkCase.labStatus.ordered",
  sent: "pfWorkCase.labStatus.sent",
  received: "pfWorkCase.labStatus.received",
  fitted: "pfWorkCase.labStatus.fitted",
  cancelled: "pfWorkCase.labStatus.cancelled",
};

/** A lab case's next step, as the button that takes it. */
export const NEXT_LAB_STEP: Partial<Record<LabCaseStatus, { status: LabCaseStatus; labelKey: string }>> = {
  ordered: { status: "sent", labelKey: "pfWorkCase.nextStep.sent" },
  sent: { status: "received", labelKey: "pfWorkCase.nextStep.received" },
  received: { status: "fitted", labelKey: "pfWorkCase.nextStep.fitted" },
};

/**
 * The lab work a chart procedure most likely needs, among the clinic's work
 * types (their keys); the form lets the doctor change it.
 */
export function workTypeFor(procedure: string, keys: readonly string[]): string {
  const p = procedure.toLowerCase();
  const match = keys.find((k) => k !== "other" && p.includes(k.replace(/_/g, " ")));
  if (match) return match;
  if (p.includes("orthodont") && keys.includes("aligner")) return "aligner";
  return keys.includes("other") ? "other" : (keys[0] ?? "");
}

export const LAB_FILE_HINT_KEY = "pfWorkCase.fileHint";

export const STAFF_ONLY_NOTE_KEY = "pfWorkCase.staffOnly";
