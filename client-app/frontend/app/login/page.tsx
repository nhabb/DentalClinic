"use client";

import Link from "next/link";
import { FaUser, FaUserMd } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { Eye, EyeOff } from "lucide-react";
import { toast } from 'sonner';
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/lib/i18n";
import { supabase } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { homeFor, rememberUser } from "@/lib/auth/session";
import { AUTH_INPUT, AUTH_LABEL, AUTH_SUBTITLE, AUTH_TITLE, AuthError, AuthShell, AuthSubmit } from "@/components/auth/AuthShell";
import { CapsLockNote, useCapsLock } from "@/components/auth/CapsLockNote";
import { ChooseClinic, isChooseClinic, type AccountChoice } from "@/components/auth/ChooseClinic";
import { ProductPreview } from "@/components/auth/ProductPreview";
import { safeStorage } from "@/lib/browser-compat";

/** The address last signed in with on this browser, offered again next time. */
const LAST_EMAIL = "bs_last_email";

type Refusal = { code?: string; unlock_by?: string; retry_after_seconds?: number } | null;

/**
 * The words for a refused sign-in. Wrong passwords lock the account for 1, 2,
 * then 5 minutes, then until someone unlocks it: the clinic's admin, or
 * Basmaflow for an admin account (the API's login-lockout.ts).
 */
function refusalText(status: number, body: Refusal, t: (key: string) => string): string {
  switch (body?.code) {
    case "login_locked": {
      const minutes = Math.max(1, Math.ceil((body.retry_after_seconds ?? 60) / 60));
      return t("login.loginLocked").replace("{n}", String(minutes));
    }
    case "login_blocked":
      return t(body.unlock_by === "basmaflow" ? "login.loginBlockedAdmin" : "login.loginBlocked");
    case "too_many_attempts":
      return t("login.tooManyAttempts");
  }
  return status === 429 ? t("login.tooManyAttempts") : t("login.invalidCredentials");
}

const DEMO_ACCOUNTS = [
  { role: "Patient",   email: "patient@demo.com",   password: "demo123", icon: FaUser,   color: "text-brand-500" },
  { role: "Doctor",    email: "doctor@demo.com",     password: "demo123", icon: FaUserMd, color: "text-leaf-500" },
];

export default function LoginPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  /** The password fits accounts in several clinics: which one to open. */
  const [clinics, setClinics] = useState<AccountChoice[] | null>(null);
  const [error, setError]       = useState("");
  const [remembered, setRemembered] = useState("");
  const { capsLockOn, handlers: capsLock } = useCapsLock();

  // Offer the address last signed in with here; "Not you?" forgets it.
  useEffect(() => {
    const last = safeStorage.getItem(LAST_EMAIL);
    if (last) {
      setRemembered(last);
      setEmail((typed) => typed || last);
      // The address is there: the password is what is left to type.
      requestAnimationFrame(() => document.getElementById("password")?.focus());
    }
  }, []);

  const forgetEmail = () => {
    safeStorage.removeItem(LAST_EMAIL);
    setRemembered("");
    setEmail("");
    document.getElementById("email")?.focus();
  };

  // Sent here by apiFetch (another tab signed in as someone else) or by the
  // Google callback (the API could not sign the account in).
  useEffect(() => {
    const reason = new URLSearchParams(window.location.search).get("reason");
    if (reason === "switched") setError(t("session.switchedAccount"));
    if (reason === "expired") setError(t("session.sessionExpired"));
    if (reason === "revoked") setError(t("session.revoked"));
    if (reason === "google") setError(t("session.googleFailed"));
    if (reason === "no_account") setError(t("session.noAccount"));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fillDemo = (acc: typeof DEMO_ACCOUNTS[0]) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setError("");
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) {
        toast.error(error.message);
        setIsLoading(false);
      }
      // No error → browser redirects to Google — nothing more to do here
    } catch {
      toast.error("Failed to start Google sign-in. Please try again.");
      setIsLoading(false);
    }
  };

  const onLogin = (e: React.FormEvent) => {
    e.preventDefault();
    void signIn();
  };

  /** Signs in; `accountId` is the clinic chosen when the password fits several. */
  const signIn = async (accountId?: string) => {
    setIsLoading(true);
    setError("");

    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password, ...(accountId ? { account_id: accountId } : {}) }),
      });

      // nginx's own 429 (too many tries from this address) is a page, not JSON.
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setError(refusalText(res.status, data, t));
        return;
      }
      if (isChooseClinic(data)) {
        setClinics(data.accounts);
        return;
      }

      // The API set the session cookie; keep only display hints here.
      const { user } = data;
      rememberUser(user);
      safeStorage.setItem(LAST_EMAIL, email.trim().toLowerCase());

      toast.success("Logged in successfully.");
      const redirect = homeFor(user.role);
      router.push(redirect);
    } catch {
      setError(t("login.serverUnreachable"));
    } finally {
      setIsLoading(false);
    }
  };

  // "Forgot password?" carries what was typed, so it is not typed twice.
  const forgotHref = email ? `/forgot-password?email=${encodeURIComponent(email)}` : "/forgot-password";

  return (
    <AuthShell aside={<ProductPreview />}>
      <h1 className={AUTH_TITLE}>{t("login.title")}</h1>
      <p className={AUTH_SUBTITLE}>{t("login.signInSubtitle")}</p>

      {error && <AuthError>{error}</AuthError>}

      {clinics && (
        <>
          <ChooseClinic accounts={clinics} busy={isLoading} onChoose={(id) => void signIn(id)} />
          <button
            type="button"
            onClick={() => setClinics(null)}
            className="mt-3 text-sm font-medium text-brand-700 underline-offset-4 hover:underline"
          >
            {t("auth.useAnotherAccount")}
          </button>
        </>
      )}

      <form className={clinics ? "hidden" : "mt-8 space-y-5"} onSubmit={onLogin}>
        <div>
          <label htmlFor="email" className={AUTH_LABEL}>
            {t("login.emailAddress")}
          </label>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            id="email"
            name="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            required
            className={`${AUTH_INPUT} rtl:text-right`}
            placeholder={t("login.emailPlaceholder")}
          />
          {remembered && email.trim().toLowerCase() === remembered && (
            <button type="button" onClick={forgetEmail} className="mt-1.5 text-sm font-medium text-brand-700 underline-offset-4 hover:underline">
              {t("login.notYou")}
            </button>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <label htmlFor="password" className="text-sm font-medium text-ink-800">
              {t("login.password")}
            </label>
            <Link href={forgotHref} className="text-sm font-medium text-brand-700 underline-offset-4 hover:underline">
              {t("login.forgotPassword")}
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              {...capsLock}
              className={`${AUTH_INPUT} pe-11`}
              placeholder={t("login.passwordPlaceholder")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? t("login.hidePassword") : t("login.showPassword")}
              aria-pressed={showPassword}
              className="absolute inset-y-0 end-0 flex w-11 items-center justify-center rounded-e-lg text-ink-400 transition-colors hover:text-ink-800"
            >
              {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
            </button>
          </div>
          <CapsLockNote on={capsLockOn} />
        </div>

        <AuthSubmit busy={isLoading} busyLabel={t("login.signingIn")}>
          {t("login.signIn")}
        </AuthSubmit>
      </form>

      <div className="my-6 flex items-center gap-4 text-xs text-ink-500">
        <span className="h-px flex-1 bg-ink-200" />
        {t("login.orContinueWith")}
        <span className="h-px flex-1 bg-ink-200" />
      </div>

      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={isLoading}
        className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-ink-300 bg-white text-[15px] font-semibold text-ink-800 transition-colors hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <FcGoogle className="text-xl" />
        {t("login.continueWithGoogle")}
      </button>

      {/* Demo credentials: local development only. A deployed site must never
          advertise working logins (the demo doctor is a clinic admin). */}
      {process.env.NODE_ENV === "development" && (
        <div className="mt-6 space-y-3 rounded-lg border border-dashed border-ink-300 p-4">
          <p className="text-xs font-medium text-ink-600">{t("login.demoAccounts")}</p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                onClick={() => fillDemo(acc)}
                className="flex items-center gap-2 rounded-md border border-ink-200 bg-white px-3 py-2 text-start transition hover:border-brand-300"
              >
                <acc.icon className={`shrink-0 text-sm ${acc.color}`} />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-ink-700">{acc.role}</span>
                  <span className="block truncate text-[10px] text-ink-500">{acc.email}</span>
                </span>
              </button>
            ))}
          </div>
          <p className="text-center text-[10px] text-ink-500">
            {t("login.passwordForAll")} <span className="font-mono font-semibold">demo123</span>
          </p>
        </div>
      )}

      <p className="mt-8 border-t border-ink-200 pt-6 text-center text-sm text-ink-600">
        {t("login.noAccount")}{" "}
        <Link href="/signup" className="font-semibold text-brand-700 underline-offset-4 hover:underline">
          {t("login.startTrial")}
        </Link>
      </p>
    </AuthShell>
  );
}
