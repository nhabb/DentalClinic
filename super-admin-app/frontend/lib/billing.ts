import type { BadgeTone } from "@/components/ui/Badge";

/**
 * What clinics pay Basmaflow, as the platform API answers it
 * (super-admin-app/backend/src/billing). Days are YYYY-MM-DD strings.
 */

export type Interval = "month" | "year";
export type SubscriptionStatus = "none" | "free" | "trial" | "trial_ended" | "active" | "due_soon" | "overdue" | "canceled";
export type PaymentMethod = "card" | "bank_transfer" | "whish" | "omt" | "cash" | "other";

export interface Plan {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: Interval;
  interval_count: number;
  description: string | null;
  is_active: boolean;
  sort_order: number;
  /** Parts beyond the core the plan includes (PLAN_FEATURES). */
  features: string[];
  /** Limits; null = no limit. */
  max_patients: number | null;
  max_staff: number | null;
  max_branches: number | null;
  /** Price for twelve months paid at once; null = not offered yearly. */
  yearly_price: number | null;
}

/**
 * The parts of Basmaflow a plan may include beyond the core, in the order
 * the API's catalog lists them (backend catalog/plan-features.ts).
 */
export const PLAN_FEATURES: { key: string; label: string }[] = [
  { key: "expenses", label: "Expenses" },
  { key: "inventory", label: "Inventory" },
  { key: "lab", label: "Lab cases" },
  { key: "specialists", label: "Outside doctors" },
  { key: "rooms", label: "Rooms board" },
  { key: "whatsapp", label: "WhatsApp and email reminders" },
  { key: "agent", label: "AI assistant" },
];

/** What a clinic may use now, by the same rule the clinic API enforces (billing/clinic-access.ts). */
export interface ClinicAccess {
  mode: "full" | "plan" | "frozen";
  plan_name: string | null;
  features: string[] | null;
  max_patients: number | null;
  max_staff: number | null;
  max_branches: number | null;
  frozen_reason: "trial_ended" | "overdue" | "canceled" | null;
  frozen_since: string | null;
  freezes_on: string | null;
}

/** Active patients, staff accounts and branches: what a plan's limits count. */
export interface ClinicUsage {
  patients: number;
  staff: number;
  branches: number;
}

/** "Full (trial)", "Clinic plan", "Frozen since 2026-12-28". */
export function accessLabel(access: ClinicAccess): string {
  if (access.mode === "frozen") return access.frozen_since ? `Frozen since ${access.frozen_since}` : "Frozen";
  if (access.mode === "plan") return access.plan_name ? `${access.plan_name} plan` : "Plan";
  return "Everything";
}

/** A plan's limits in one line: "300 patients · 3 staff · 1 branch". */
export function limitsLine(plan: Pick<Plan, "max_patients" | "max_staff" | "max_branches">): string {
  const one = (n: number | null, singular: string, plural: string) =>
    n === null ? `unlimited ${plural}` : `${n.toLocaleString("en-US")} ${n === 1 ? singular : plural}`;
  return [
    one(plan.max_patients, "patient", "patients"),
    one(plan.max_staff, "staff account", "staff accounts"),
    one(plan.max_branches, "branch", "branches"),
  ].join(" · ");
}

export interface SubscriptionState {
  status: SubscriptionStatus;
  paid_until: string | null;
  days_left: number | null;
}

export interface SubscriptionRow extends SubscriptionState {
  organization: { id: string; name: string; slug: string; is_active: boolean };
  plan: Plan | null;
  access: ClinicAccess;
  last_payment: { amount: number; currency: string; paid_at: string } | null;
}

export interface SubscriptionPayment {
  id: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  reference: string | null;
  paid_at: string;
  period_start: string;
  period_end: string;
  note: string | null;
  plan: string | null;
  recorded_by: string | null;
}

export interface ClinicSubscription extends SubscriptionState {
  plan: Plan | null;
  note: string | null;
  canceled_at: string | null;
  /** The platform does not charge this clinic (status reads "free" unless canceled). */
  is_free: boolean;
  access: ClinicAccess;
  usage: ClinicUsage;
  payments: SubscriptionPayment[];
}

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  bank_transfer: "Bank transfer",
  whish: "Whish",
  omt: "OMT",
  cash: "Cash",
  card: "Card",
  other: "Other",
};

/** Offered when recording by hand; card payments will come from the gateway. */
export const MANUAL_METHODS: PaymentMethod[] = ["bank_transfer", "whish", "omt", "cash", "other"];

export const STATUS_LABEL: Record<SubscriptionStatus, string> = {
  free: "Free",
  trial: "Free trial",
  trial_ended: "Trial ended",
  active: "Active",
  due_soon: "Due soon",
  overdue: "Overdue",
  canceled: "Canceled",
  none: "Not subscribed",
};

export const STATUS_TONE: Record<SubscriptionStatus, BadgeTone> = {
  free: "leaf",
  trial: "neutral",
  trial_ended: "honey",
  active: "leaf",
  due_soon: "honey",
  overdue: "brick",
  canceled: "neutral",
  none: "neutral",
};

/** "per month", "every 3 months", "per year". */
export function intervalLabel(plan: Pick<Plan, "interval" | "interval_count">): string {
  return plan.interval_count === 1 ? `per ${plan.interval}` : `every ${plan.interval_count} ${plan.interval}s`;
}

/** How many months one period of a plan lasts, to prefill "covers". */
export function planMonths(plan: Pick<Plan, "interval" | "interval_count">): number {
  return plan.interval === "year" ? 12 * plan.interval_count : plan.interval_count;
}

/** The line under a status: "12 days left", "3 days overdue", "until 31 Jan". */
export function daysLine(state: SubscriptionState): string | null {
  if (state.days_left === null) return null;
  if (state.status === "canceled") return state.days_left >= 0 ? `service until ${state.paid_until}` : `ended ${state.paid_until}`;
  if (state.status === "trial") return state.days_left === 0 ? "last day of the trial" : `${state.days_left} day${state.days_left === 1 ? "" : "s"} of trial left`;
  if (state.status === "trial_ended") return `ended ${-state.days_left} day${state.days_left === -1 ? "" : "s"} ago`;
  if (state.days_left < 0) return `${-state.days_left} day${state.days_left === -1 ? "" : "s"} overdue`;
  if (state.days_left === 0) return "last paid day is today";
  return `${state.days_left} day${state.days_left === 1 ? "" : "s"} left`;
}

/** Today in the platform's calendar (the API counts days in Asia/Beirut too). */
export function platformToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Beirut", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

// ── Day arithmetic, the same rules as the API (backend billing/subscription-status.ts) ──

const DAY_MS = 86_400_000;
const iso = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(day: string, days: number): string {
  return iso(new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS));
}

export function addMonths(day: string, months: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return iso(target);
}

/** A clinic keeps its plan this many days after its paid time ends, then freezes (the API's FROZEN_AFTER_DAYS_LATE). */
const FROZEN_AFTER_DAYS_LATE = 14;

/**
 * The period a payment would cover, to show before it is recorded: the API's
 * coverage() (subscription-status.ts), step for step.
 */
export function coveragePreview(
  current: Pick<ClinicSubscription, "paid_until" | "canceled_at" | "status" | "is_free">,
  paidAt: string,
  months: number,
  from?: string,
): { start: string; end: string } {
  let paidUntil = current.paid_until && !current.canceled_at ? current.paid_until.slice(0, 10) : null;
  // A trial is a gift: paid after it ended, the paid time starts on the day paid.
  const trial = current.status === "trial" || current.status === "trial_ended";
  if (paidUntil && trial && paidUntil < paidAt) paidUntil = null;
  // Free time is a gift too.
  if (current.is_free) paidUntil = null;
  let start = from || (paidUntil ? addDays(paidUntil, 1) : paidAt);
  // A clinic frozen for paying late pays for the grace days it used, not the time it was locked out.
  if (!from && paidUntil) {
    const graceUsed = addDays(paidAt, -FROZEN_AFTER_DAYS_LATE);
    if (graceUsed > start) start = graceUsed;
  }
  return { start, end: addDays(addMonths(start, months), -1) };
}
