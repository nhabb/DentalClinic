/** What the API sends back when it refuses a sign-in. */
type Refusal = { code?: string; unlock_by?: string; retry_after_seconds?: number } | null;

/**
 * The words for a refused sign-in, wherever one happens (the sign-in page,
 * a clinic chosen after a new password, Switch clinic). Wrong passwords lock
 * the person for 1, 2, then 5 minutes, then until someone unlocks it: the
 * clinic's admin, or Basmaflow for an admin account (the API's
 * login-lockout.ts). Status 0 is a request that never reached the API.
 */
export function signInRefusalText(status: number, body: unknown, t: (key: string) => string): string {
  const refusal = (body && typeof body === "object" ? body : null) as Refusal;
  switch (refusal?.code) {
    case "login_locked": {
      const minutes = Math.max(1, Math.ceil((refusal.retry_after_seconds ?? 60) / 60));
      return t("login.loginLocked").replace("{n}", String(minutes));
    }
    case "login_blocked":
      return t(refusal.unlock_by === "basmaflow" ? "login.loginBlockedAdmin" : "login.loginBlocked");
    case "too_many_attempts":
      return t("login.tooManyAttempts");
    case "account_not_found":
      return t("login.accountNotFound");
  }
  if (status === 0 || status >= 500) return t("login.serverUnreachable");
  return status === 429 ? t("login.tooManyAttempts") : t("login.invalidCredentials");
}
