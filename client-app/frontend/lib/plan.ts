/**
 * What the clinic's Basmaflow plan lets it use, as the API computes it
 * (backend src/shared/subscription/clinic-access.ts, sent on /auth/me and
 * GET /subscription). The API enforces it; screens use it to show what a
 * plan leaves out as locked instead of hiding it from the clinic's admin.
 */

export type PlanFeature = "expenses" | "inventory" | "lab" | "specialists" | "rooms" | "whatsapp" | "agent";
export type AccessMode = "full" | "plan" | "frozen";

export interface ClinicAccess {
  mode: AccessMode;
  status: string;
  plan_name: string | null;
  /** Features beyond the core the clinic may use; null = all of them. */
  features: string[] | null;
  max_patients: number | null;
  max_staff: number | null;
  max_branches: number | null;
  frozen_reason: "trial_ended" | "overdue" | "canceled" | null;
  frozen_since: string | null;
  /** The day it freezes if nothing is paid; null when no freeze is coming. */
  freezes_on: string | null;
}

/**
 * The permission prefixes each feature unlocks. Mirrors PLAN_FEATURES in the
 * backend (plan-features.ts); every other permission is core, in every plan.
 */
export const PLAN_FEATURES: readonly { key: PlanFeature; prefixes: readonly string[] }[] = [
  { key: "expenses", prefixes: ["expenses:"] },
  { key: "inventory", prefixes: ["inventory:"] },
  { key: "lab", prefixes: ["lab:"] },
  { key: "specialists", prefixes: ["specialists:"] },
  { key: "rooms", prefixes: ["rooms:"] },
  { key: "whatsapp", prefixes: ["whatsapp:"] },
  { key: "agent", prefixes: ["agent:"] },
];

/** The feature a permission belongs to, or null when it is core. */
export function featureOfPermission(permission: string): PlanFeature | null {
  return PLAN_FEATURES.find((f) => f.prefixes.some((p) => permission.startsWith(p)))?.key ?? null;
}

/** True when the plan includes the feature (no access known = assume it does; the API decides). */
export function planIncludes(access: ClinicAccess | null | undefined, feature: string): boolean {
  return !access?.features || access.features.includes(feature);
}

/** Where a clinic chooses or changes its plan. */
export const PLANS_PAGE = "/admin/settings/subscription";
/** Where a frozen clinic's people land. */
export const PAUSED_PAGE = "/paused";
