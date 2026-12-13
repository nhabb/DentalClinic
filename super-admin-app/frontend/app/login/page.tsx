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

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [remembered, setRemembered] = useState("");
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const result = await post<{ token: string; user: PlatformUser }>("/auth/login", { email, password });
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
