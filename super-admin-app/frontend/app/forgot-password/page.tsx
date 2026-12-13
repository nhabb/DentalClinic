"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { ApiError, post } from "@/lib/api";
import { session, type PlatformUser } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { AUTH_BUTTON, AUTH_INPUT, AUTH_LABEL, AuthShell, AuthSpinner } from "@/components/console/AuthShell";
import { meetsPasswordRules, PasswordRules } from "@/components/console/PasswordRules";

/**
 * "Forgot password?": the admin's email, then the 6-digit code the API emails
 * and a new password, which signs them in. The API answers the first step the
 * same for any address, so the page never says whether the email is an admin's.
 */
export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // The sign-in page passes the address it had; read here, not in a state initializer, because the page renders on the server first.
  useEffect(() => {
    const typed = new URLSearchParams(window.location.search).get("email");
    if (typed) setEmail(typed);
  }, []);

  const matches = confirm.length > 0 && password === confirm;
  const canReset = /^\d{6}$/.test(code) && meetsPasswordRules(password) && matches && !submitting;

  /** Runs one call with the spinner and the error box. */
  const run = async (call: () => Promise<void>) => {
    setSubmitting(true);
    setError("");
    try {
      await call();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reach the platform API");
    } finally {
      setSubmitting(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      await post<{ message: string }>("/auth/password/forgot", { email });
      setCode("");
      setCodeSent(true);
    });

  const useAnotherEmail = () => {
    setCodeSent(false);
    setError("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeSent) {
      void sendCode();
      return;
    }
    if (!canReset) return;
    void run(async () => {
      const result = await post<{ token: string; user: PlatformUser }>("/auth/password/reset", {
        email,
        code,
        new_password: password,
      });
      session.start(result.token, result.user);
      toast.success(`Password changed. Welcome back, ${result.user.first_name}`);
      router.replace("/");
    });
  };

  const type = showPassword ? "text" : "password";

  return (
    <AuthShell
      title="Forgot password"
      subtitle={
        codeSent ? (
          <>
            If <span className="font-medium text-ink-800">{email}</span> is a platform admin&apos;s address, we emailed it a
            6-digit code. It works for 15 minutes.
          </>
        ) : (
          "Enter your email and we'll send you a code to choose a new password."
        )
      }
      error={error}
    >
      <form onSubmit={submit} className="mt-8 space-y-5">
        {!codeSent ? (
          <div>
            <label htmlFor="email" className={AUTH_LABEL}>
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={AUTH_INPUT}
              placeholder="you@example.com"
            />
          </div>
        ) : (
          <>
            <div>
              <label htmlFor="code" className={AUTH_LABEL}>
                Code from your email
              </label>
              <input
                id="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className={cn(AUTH_INPUT, "text-center font-mono text-xl tracking-[0.5em]")}
              />
              <p className="mt-2.5 text-xs text-ink-500">
                No email?{" "}
                <button
                  type="button"
                  onClick={() => void sendCode()}
                  disabled={submitting}
                  className="font-medium text-brand-700 underline-offset-2 hover:underline disabled:opacity-50"
                >
                  Send a new code
                </button>{" "}
                or{" "}
                <button
                  type="button"
                  onClick={useAnotherEmail}
                  className="font-medium text-brand-700 underline-offset-2 hover:underline"
                >
                  use another email
                </button>
                .
              </p>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <label htmlFor="new-password" className="text-sm font-medium text-ink-800">
                  New password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  className="flex items-center gap-1.5 text-xs font-medium text-ink-500 hover:text-ink-900"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <input
                id="new-password"
                type={type}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-describedby="password-rules"
                className={AUTH_INPUT}
              />
              <PasswordRules password={password} id="password-rules" />
            </div>

            <div>
              <label htmlFor="confirm-password" className={AUTH_LABEL}>
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type={type}
                required
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={AUTH_INPUT}
              />
              {confirm.length > 0 && !matches && (
                <p className="mt-2 text-xs text-brick-600">The two new passwords do not match.</p>
              )}
            </div>
          </>
        )}

        <button type="submit" disabled={submitting || (codeSent && !canReset)} className={AUTH_BUTTON}>
          {submitting && <AuthSpinner />}
          {codeSent ? (submitting ? "Saving…" : "Set new password") : submitting ? "Sending…" : "Email me a code"}
        </button>

        <p className="text-center text-sm">
          <Link href="/login" className="font-semibold text-brand-700 underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
