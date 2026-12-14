import { ENDPOINTS } from "./endpoints";
import { json, request } from "./request";

/** A clinic signing itself up on basmaflow.com (no password: it is chosen from the emailed link). */
export interface ClinicSignup {
  clinic_name: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  city?: string;
  accept_terms: boolean;
  /** Hidden from people; a bot that fills it is ignored. */
  website?: string;
}

export interface SignupAnswer {
  email: string;
  /** False when the mail server did not take the message: offer to send it again. */
  emailed: boolean;
  trial_days: number;
  trial_ends?: string | null;
}

export const signUpClinic = (body: ClinicSignup) => request<SignupAnswer>(ENDPOINTS.AUTH.SIGNUP, json("POST", body));

/** Whether clinics may start a free trial by themselves (opened in the platform console). */
export const fetchSignupStatus = () => request<{ open: boolean }>(ENDPOINTS.AUTH.SIGNUP_STATUS);

export const resendSignupEmail = (email: string) =>
  request<{ ok: true }>(ENDPOINTS.AUTH.SIGNUP_RESEND, json("POST", { email }));
