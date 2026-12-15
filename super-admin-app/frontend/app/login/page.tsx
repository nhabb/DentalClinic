"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { ApiError, post } from "@/lib/api";
import { session, type PlatformUser } from "@/lib/auth";
import { AUTH_BUTTON, AUTH_INPUT, AUTH_LABEL, AuthShell, AuthSpinner } from "@/components/console/AuthShell";
import { CapsLockNote, useCapsLock } from "@/components/console/CapsLock";

/** The address last signed in with on this browser, offered again next time. */
const LAST_EMAIL = "bs_console_last_email";

const readLastEmail = () => {
  try {
    return localStorage.getItem(LAST_EMAIL) ?? "";
  } catch {
    return "";
  }
};
const writeLastEmail = (value: string | null) => {
  try {
    if (value) localStorage.setItem(LAST_EMAIL, value);
    else localStorage.removeItem(LAST_EMAIL);
  } catch {
    /* private window: nothing remembered */
  }
};

/**
 * The API's trust for this browser, per admin email: with it the emailed code
 * is skipped for 30 days (the password never is). The API checks it at every
 * sign-in and refuses it after a password change.
 */
const trustKey = (address: string) => `bs_console_trust:${address.trim().toLowerCase()}`;
const readTrust = (address: string) => {
  try {
    return localStorage.getItem(trustKey(address)) ?? undefined;
  } catch {
    return undefined;
  }
};
const writeTrust = (address: string, value: string | null) => {
  try {
    if (value) localStorage.setItem(trustKey(address), value);
    else localStorage.removeItem(trustKey(address));
  } catch {
    /* private window: the code is asked each time */
  }
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [remembered, setRemembered] = useState("");
  /** Where the sign-in code went ("op***@platform.com"), once the password was accepted. */
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [trustBrowser, setTrustBrowser] = useState(false);
  const { capsLockOn, handlers: capsLock } = useCapsLock();

  useEffect(() => {
    if (session.token()) router.replace("/");
  }, [router]);

  // Offer the address last signed in with here; "Not you?" forgets it.
  useEffect(() => {
    const last = readLastEmail();
    if (!last) return;
    setRemembered(last);
    setEmail((typed) => typed || last);
    requestAnimationFrame(() => document.getElementById("password")?.focus());
  }, []);

  const forgetEmail = () => {
    writeLastEmail(null);
    setRemembered("");
    setEmail("");
    document.getElementById("email")?.focus();
  };

  type LoginAnswer =
    | { token: string; user: PlatformUser; trusted_browser?: string }
    | { step: "code"; email_hint: string };

  /**
   * Two steps: the password, then the 6-digit code the API emails once the
   * password is right (sent again with the same password). A console with no
   * mail server signs in at the first step.
   */
  const signIn = async (withCode: string | null) => {
    setError("");
    setSubmitting(true);
    try {
      const trust = readTrust(email);
      const result = await post<LoginAnswer>("/auth/login", {
        email,
        password,
        ...(withCode ? { code: withCode, trust_browser: trustBrowser } : {}),
        ...(trust ? { trusted_browser: trust } : {}),
      });
      if ("step" in result) {
        // A trust the API no longer accepts (expired, or the password changed) is dropped.
        if (trust) writeTrust(email, null);
        setCodeSentTo(result.email_hint);
        setCode("");
        requestAnimationFrame(() => document.getElementById("code")?.focus());
        return;
      }
      if (result.trusted_browser) writeTrust(email, result.trusted_browser);
      session.start(result.token, result.user);
      writeLastEmail(email.trim().toLowerCase());
      toast.success(`Welcome back, ${result.user.first_name}`);
      router.replace("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reach the platform API");
    } finally {
      setSubmitting(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void signIn(codeSentTo ? code.trim() : null);
  };

  if (codeSentTo) {
    return (
      <AuthShell title="Check your email" subtitle={`We sent a 6-digit code to ${codeSentTo}.`} error={error}>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="code" className={AUTH_LABEL}>
              Sign-in code
            </label>
            <input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className={`${AUTH_INPUT} tracking-[0.4em]`}
              placeholder="123456"
            />
          </div>
          <label className="flex items-start gap-2 text-sm text-ink-700">
            <input
              type="checkbox"
              checked={trustBrowser}
              onChange={(e) => setTrustBrowser(e.target.checked)}
              className="mt-0.5 h-4 w-4"
            />
            <span>
              Trust this browser for 30 days
              <span className="block text-xs text-ink-500">
                Your password is still asked every time; the code is not. Only on a computer you alone use.
              </span>
            </span>
          </label>
          <button type="submit" disabled={submitting || code.length !== 6} className={AUTH_BUTTON}>
            {submitting ? (
              <>
                <AuthSpinner />
                Signing in…
              </>
            ) : (
              "Sign in"
            )}
          </button>
          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void signIn(null)}
              className="font-medium text-brand-700 underline-offset-4 hover:underline"
            >
              Send a new code
            </button>
            <button
              type="button"
              onClick={() => {
                setCodeSentTo(null);
                setCode("");
                setPassword("");
                setError("");
              }}
              className="font-medium text-ink-600 underline-offset-4 hover:underline"
            >
              Use another account
            </button>
          </div>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Sign in" subtitle="Use your Basmaflow operator account." error={error}>
      <form onSubmit={submit} className="mt-8 space-y-5">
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
          {remembered && email.trim().toLowerCase() === remembered && (
            <button type="button" onClick={forgetEmail} className="mt-1.5 text-sm font-medium text-brand-700 underline-offset-4 hover:underline">
              Not you? Use another email
            </button>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <label htmlFor="password" className="text-sm font-medium text-ink-800">
              Password
            </label>
            <Link
              href={email ? `/forgot-password?email=${encodeURIComponent(email)}` : "/forgot-password"}
              className="text-sm font-medium text-brand-700 underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              {...capsLock}
              className={`${AUTH_INPUT} pe-11`}
              placeholder="Your password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 end-0 flex w-11 items-center justify-center rounded-e-lg text-ink-400 transition-colors hover:text-ink-800"
            >
              {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
            </button>
          </div>
          <CapsLockNote on={capsLockOn} />
        </div>

        <button type="submit" disabled={submitting} className={AUTH_BUTTON}>
          {submitting ? (
            <>
              <AuthSpinner />
              Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>
    </AuthShell>
  );
}
