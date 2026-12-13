"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslation } from "@/lib/i18n";
import { ApiError } from "@/lib/api/request";
import { forgotPassword } from "@/lib/api/password";
import { AUTH_INPUT, AUTH_LABEL, AUTH_SUBTITLE, AUTH_TITLE, AuthError, AuthShell, AuthSubmit } from "@/components/auth/AuthShell";
import { CodeStep } from "@/components/auth/CodeStep";

/**
 * "Forgot password?": the email address, then the 6-digit code that was sent
 * to it with a new password. Ends signed in. The first step answers the same
 * whether or not the address has an account.
 */
export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // The login page passes what was typed there (?email=), so it is not typed twice.
  useEffect(() => {
    const given = new URLSearchParams(window.location.search).get("email");
    if (given) setEmail(given);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const address = email.trim();
      await forgotPassword(address);
      setSentTo(address);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 429 ? t("auth.tooMany") : t("auth.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      {sentTo ? (
        <CodeStep email={sentTo} purpose="reset" onResend={() => forgotPassword(sentTo)} onBack={() => setSentTo(null)} />
      ) : (
        <>
          <h1 className={AUTH_TITLE}>{t("auth.forgotTitle")}</h1>
          <p className={AUTH_SUBTITLE}>{t("auth.forgotSubtitle")}</p>
          {error && <AuthError>{error}</AuthError>}
          <form className="mt-8 space-y-5" onSubmit={submit}>
            <div>
              <label htmlFor="email" className={AUTH_LABEL}>
                {t("login.emailAddress")}
              </label>
              <input
                id="email"
                type="email"
                dir="ltr"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`${AUTH_INPUT} rtl:text-right`}
                placeholder={t("login.emailPlaceholder")}
              />
            </div>
            <AuthSubmit busy={busy} busyLabel={t("auth.sending")}>
              {t("auth.sendCode")}
            </AuthSubmit>
          </form>
          <p className="mt-8 border-t border-ink-200 pt-6 text-center text-sm">
            <Link href="/login" className="font-semibold text-brand-700 underline-offset-4 hover:underline">
              {t("auth.backToLogin")}
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
