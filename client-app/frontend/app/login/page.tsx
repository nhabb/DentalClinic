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
import { Wordmark } from "@/components/brand/BrandMark";
import { LanguagePicker } from "@/components/marketing/LanguagePicker";
import { arabicFont } from "@/components/marketing/fonts";

const DEMO_ACCOUNTS = [
  { role: "Patient",   email: "patient@demo.com",   password: "demo123", icon: FaUser,   color: "text-brand-500" },
  { role: "Doctor",    email: "doctor@demo.com",     password: "demo123", icon: FaUserMd, color: "text-leaf-500" },
];

const INPUT =
  "block h-12 w-full rounded-xl border border-ink-200 bg-white px-4 text-[15px] text-ink-950 placeholder:text-ink-400 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10";

/** The photo half (large screens): the same picture and words as basmaflow.com. */
function PhotoPanel() {
  const { t } = useTranslation();
  return (
    <aside className="relative isolate hidden overflow-hidden bg-ink-950 lg:block">
      <img
        src="/marketing/implant.avif"
        alt=""
        className="absolute inset-0 -z-10 h-full w-full object-cover saturate-[0.8]"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-700/35 to-leaf-600/20 mix-blend-multiply" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950/95 via-ink-950/30 to-ink-950/50" />
      <div className="flex h-full flex-col justify-between p-12 xl:p-16">
        <Link href="/" aria-label="Basmaflow" className="w-fit">
          <Wordmark tone="light" />
        </Link>
        <div className="max-w-lg">
          <p className="font-display text-5xl font-medium leading-[1.04] tracking-tight text-white xl:text-6xl">
            {t("marketing.hero.titleStart")}
            <br />
            <span className="italic text-leaf-200 rtl:not-italic">{t("marketing.hero.titleAccent")}</span>
          </p>
          <p className="mt-6 max-w-sm text-base leading-relaxed text-white/60">{t("marketing.footer.tagline")}</p>
        </div>
      </div>
    </aside>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError]       = useState("");

  // Sent here by apiFetch (another tab signed in as someone else) or by the
  // Google callback (the API could not sign the account in).
  useEffect(() => {
    const reason = new URLSearchParams(window.location.search).get("reason");
    if (reason === "switched") setError(t("session.switchedAccount"));
    if (reason === "expired") setError(t("session.sessionExpired"));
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

  const onLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(t("login.invalidCredentials"));
        return;
      }

      // The API set the session cookie; keep only display hints here.
      const { user } = data;
      rememberUser(user);

      toast.success("Logged in successfully.");
      const redirect = homeFor(user.role);
      router.push(redirect);
    } catch {
      setError(t("login.serverUnreachable"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`marketing min-h-screen bg-white lg:grid lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] ${arabicFont.variable}`}>
      <PhotoPanel />

      <main className="flex min-h-screen flex-col px-6 py-7 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="Basmaflow" className="lg:invisible">
            <Wordmark tone="dark" />
          </Link>
          <LanguagePicker tone="onLight" />
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-14">
          <h1 className="font-display text-4xl font-medium tracking-tight text-ink-950 sm:text-[2.75rem]">
            {t("login.welcomeBack")}
          </h1>
          <p className="mt-3 text-[15px] text-ink-500">{t("login.signInSubtitle")}</p>

          {error && (
            <p role="alert" className="mt-8 rounded-xl border border-brick-200 bg-brick-50 px-4 py-3 text-sm text-brick-700">
              {error}
            </p>
          )}

          <form className="mt-10 space-y-5" onSubmit={onLogin}>
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-ink-700">
                {t("login.emailAddress")}
              </label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className={INPUT}
                placeholder={t("login.emailPlaceholder")}
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-ink-700">
                {t("login.password")}
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  className={`${INPUT} pe-12`}
                  placeholder={t("login.passwordPlaceholder")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? t("login.hidePassword") : t("login.showPassword")}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 end-0 flex w-12 items-center justify-center rounded-e-xl text-ink-400 transition-colors hover:text-ink-800"
                >
                  {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink-950 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(19_24_35/0.7)] transition-colors hover:bg-ink-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  {t("login.signingIn")}
                </>
              ) : (
                t("login.signIn")
              )}
            </button>
          </form>

          <div className="my-8 flex items-center gap-4 text-xs text-ink-400">
            <span className="h-px flex-1 bg-ink-200" />
            {t("login.orContinueWith")}
            <span className="h-px flex-1 bg-ink-200" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-ink-200 bg-white text-[15px] font-semibold text-ink-800 transition-colors hover:border-ink-300 hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FcGoogle className="text-xl" />
            {t("login.continueWithGoogle")}
          </button>

          {/* Demo credentials: local development only. A deployed site must never
              advertise working logins (the demo doctor is a clinic admin). */}
          {process.env.NODE_ENV === "development" && (
            <div className="mt-8 space-y-3 rounded-xl border border-dashed border-ink-200 p-4">
              <p className="text-xs font-medium text-ink-500">{t("login.demoAccounts")}</p>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => fillDemo(acc)}
                    className="flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-2 text-start transition hover:border-brand-300"
                  >
                    <acc.icon className={`shrink-0 text-sm ${acc.color}`} />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-ink-700">{acc.role}</span>
                      <span className="block truncate text-[10px] text-ink-400">{acc.email}</span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="text-center text-[10px] text-ink-400">
                {t("login.passwordForAll")} <span className="font-mono font-semibold">demo123</span>
              </p>
            </div>
          )}

          <p className="mt-10 text-center text-sm text-ink-500">
            {t("login.noAccount")}{" "}
            <Link href="/signup" className="font-semibold text-ink-950 underline-offset-4 hover:underline">
              {t("login.startTrial")}
            </Link>
          </p>
        </div>

        <p className="text-center text-xs text-ink-400">© {new Date().getFullYear()} Basmaflow</p>
      </main>
    </div>
  );
}
