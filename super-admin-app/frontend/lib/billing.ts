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
}

export interface SubscriptionState {
  status: SubscriptionStatus;
  paid_until: string | null;
  days_left: number | null;
}

export interface SubscriptionRow extends SubscriptionState {
  organization: { id: string; name: string; slug: string; is_active: boolean };
  plan: Plan | null;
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

/** The period a payment would cover, to show before it is recorded. */
export function coveragePreview(
  current: Pick<ClinicSubscription, "paid_until" | "canceled_at" | "status" | "is_free">,
  paidAt: string,
  months: number,
  from?: string,
): { start: string; end: string } {
  // A trial that ended and free time are gifts, not debts: the paid time starts on the day paid.
  const gift = current.status === "trial_ended" || current.is_free;
  const paidUntil = current.paid_until && !current.canceled_at && !gift ? current.paid_until : null;
  const start = from || (paidUntil ? addDays(paidUntil, 1) : paidAt);
  return { start, end: addDays(addMonths(start, months), -1) };
}
