import { ENDPOINTS } from "./endpoints";
import { request } from "./request";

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
}

export const fetchSubscription = () => request<ClinicSubscription>(ENDPOINTS.SUBSCRIPTION.MINE);

export const fetchPublicPlans = () => request<PublicPlan[]>(ENDPOINTS.SUBSCRIPTION.PLANS);
