import { ENDPOINTS } from "./endpoints";
import { request } from "./request";
import type { ClinicAccess } from "@/lib/plan";

/**
 * What the clinic pays Basmaflow (read-only; the platform console records
 * payments). Days are YYYY-MM-DD strings in the platform's calendar.
 */

export type SubscriptionStatus = "none" | "free" | "trial" | "trial_ended" | "active" | "due_soon" | "overdue" | "canceled";
export type PaymentMethod = "card" | "bank_transfer" | "whish" | "omt" | "cash" | "other";

export interface PublicPlan {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: "month" | "year";
  interval_count: number;
  description: string | null;
  /** Parts beyond the core the plan includes (lib/plan.ts PLAN_FEATURES). */
  features: string[];
  /** Limits; null = no limit. */
  max_patients: number | null;
  max_staff: number | null;
  max_branches: number | null;
  /** Price for twelve months paid at once; null = not offered yearly. */
  yearly_price: number | null;
}

/** Active patients, staff accounts and branches: what the plan's limits count. */
export interface ClinicUsage {
  patients: number;
  /** Staff seats taken: active accounts, and deactivated ones that signed in within 30 days. */
  staff: number;
  branches: number;
  /** Of `staff`, deactivated accounts still holding their seat. */
  staff_held: number;
  /** When the first of those frees its seat (ISO); null when none is held. */
  staff_frees_at: string | null;
}

export interface ClinicSubscription {
  plan: PublicPlan | null;
  status: SubscriptionStatus;
  paid_until: string | null;
  /** Days from today to paid_until: 0 = today is the last paid day, negative = overdue. */
  days_left: number | null;
  payments: {
    id: string;
    amount: number;
    currency: string;
    method: PaymentMethod;
    reference: string | null;
    paid_at: string;
    period_start: string;
    period_end: string;
    plan: string | null;
  }[];
  /** Bank details or a Whish number set by Basmaflow; null = the screen's default text. */
  how_to_pay: string | null;
  /** True once a card gateway is connected. */
  card_payments: boolean;
  /** What the plan lets the clinic use now, and how much of it is used. */
  access: ClinicAccess;
  usage: ClinicUsage;
}

export const fetchSubscription = () => request<ClinicSubscription>(ENDPOINTS.SUBSCRIPTION.MINE);

export const fetchPublicPlans = () => request<PublicPlan[]>(ENDPOINTS.SUBSCRIPTION.PLANS);
