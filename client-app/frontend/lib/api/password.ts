import { ENDPOINTS } from "./endpoints";
import { json, request } from "./request";
import type { SessionUser } from "@/lib/auth/session";
import type { ChooseClinicAnswer } from "@/components/auth/ChooseClinic";

/** What the API answers when it signs someone in (the session itself is a cookie). */
export interface SignedIn {
  user: SessionUser;
  token: string;
}

/** "Forgot password?": emails a 6-digit code; the answer is the same for any address. */
export const forgotPassword = (email: string) => request<{ ok: true }>(ENDPOINTS.AUTH.PASSWORD_FORGOT, json("POST", { email }));

/** The emailed code and a new password: sets it and signs in (sign-up confirmation and forgotten passwords). */
export const setPasswordWithCode = (body: { email: string; code: string; password: string }) =>
  // A person with accounts in several clinics is asked which one, then signs in with the new password.
  request<SignedIn | ChooseClinicAnswer>(ENDPOINTS.AUTH.PASSWORD_CODE, json("POST", body));

/** Whether an invite link's token still works, and whose it is. */
export const validateSetupLink = (token: string) =>
  request<{ valid: boolean; first_name?: string; email?: string }>(
    `${ENDPOINTS.AUTH.SET_PASSWORD}/validate?token=${encodeURIComponent(token)}`,
  );

/** Sets the password from an invite link and signs in. */
export const setPasswordWithLink = (token: string, password: string) =>
  request<SignedIn>(ENDPOINTS.AUTH.SET_PASSWORD, json("POST", { token, password }));
