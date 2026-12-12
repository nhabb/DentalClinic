"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { ApiError, post } from "@/lib/api";
import { session, type PlatformUser } from "@/lib/auth";
import { Wordmark } from "@/components/brand/BrandMark";

const INPUT =
  "block h-12 w-full rounded-xl border border-ink-200 bg-white px-4 text-[15px] text-ink-950 placeholder:text-ink-400 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10";

/** The picture half (large screens): the X-ray, so the console reads as its own place. */
function PhotoPanel() {
  return (
    <aside className="relative isolate hidden overflow-hidden bg-ink-950 lg:block">
      <img
        src="/console/xray.avif"
        alt=""
        className="absolute inset-0 -z-10 h-full w-full object-cover opacity-40 mix-blend-luminosity"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_20%_10%,rgb(37_99_235/0.35),transparent_70%)]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_50%_at_90%_90%,rgb(65_168_173/0.25),transparent_70%)]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-ink-950/40 to-ink-950/60" />

      <div className="flex h-full flex-col justify-between p-12 xl:p-16">
        <div className="flex items-center gap-3">
          <Wordmark tone="light" />
          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/70">
            Console
          </span>
        </div>
        <div className="max-w-lg">
          <p className="font-display text-5xl font-medium leading-[1.04] tracking-tight text-white xl:text-6xl">
            Every clinic,
            <br />
            <span className="italic text-leaf-200">one console.</span>
          </p>
          <p className="mt-6 max-w-sm text-base leading-relaxed text-white/60">
            Onboard new clinics, manage their accounts and roles, and keep an eye on how the platform is used.
          </p>
        </div>
      </div>
    </aside>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (session.token()) router.replace("/");
  }, [router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const result = await post<{ token: string; user: PlatformUser }>("/auth/login", { email, password });
      session.start(result.token, result.user);
      toast.success(`Welcome back, ${result.user.first_name}`);
      router.replace("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reach the platform API");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
      <PhotoPanel />

      <main className="flex min-h-screen flex-col px-6 py-7 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between gap-4 lg:invisible">
          <Wordmark tone="dark" />
          <span className="rounded-full border border-ink-200 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-500">
            Console
          </span>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-14">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
            <ShieldCheck className="h-4 w-4" aria-hidden />
            Platform administrators only
          </p>
          <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink-950 sm:text-[2.75rem]">Sign in</h1>
          <p className="mt-3 text-[15px] text-ink-500">Use your Basmaflow operator account.</p>

          {error && (
            <p role="alert" className="mt-8 rounded-xl border border-brick-200 bg-brick-50 px-4 py-3 text-sm text-brick-700">
              {error}
            </p>
          )}

          <form onSubmit={submit} className="mt-10 space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-ink-700">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-ink-700">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${INPUT} pe-12`}
                  placeholder="Your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 end-0 flex w-12 items-center justify-center rounded-e-xl text-ink-400 transition-colors hover:text-ink-800"
                >
                  {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink-950 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(19_24_35/0.7)] transition-colors hover:bg-ink-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Signing in…
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-ink-400">
          © {new Date().getFullYear()} Basmaflow ·{" "}
          <a href="https://basmaflow.com" className="underline-offset-4 hover:text-ink-700 hover:underline">
            basmaflow.com
          </a>
        </p>
      </main>
    </div>
  );
}
