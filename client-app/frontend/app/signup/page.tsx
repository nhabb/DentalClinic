"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { ApiError } from "@/lib/api/request";
import { resendSignupEmail, signUpClinic, type ClinicSignup } from "@/lib/api/signup";
import { AUTH_INPUT, AUTH_LABEL, AuthError, AuthShell, AuthSubmit } from "@/components/auth/AuthShell";
import { CodeStep } from "@/components/auth/CodeStep";

const PERKS = ["perk1", "perk2", "perk3"];

const EMPTY: ClinicSignup = {
  clinic_name: "",
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  city: "",
  accept_terms: false,
  website: "",
};

/** The photo panel's words: what the trial gives. */
function TrialPanel() {
  const { t } = useTranslation();
  return (
    <>
      <p className="font-display text-5xl font-medium leading-[1.04] tracking-tight text-white xl:text-6xl">
        {t("trial.panelTitle")}
        <br />
        <span className="italic text-leaf-200 rtl:not-italic">{t("trial.panelAccent")}</span>
      </p>
      <ul className="mt-8 space-y-3">
        {PERKS.map((p) => (
          <li key={p} className="flex items-center gap-3 text-[15px] text-white/80">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20">
              <Check className="h-3.5 w-3.5 text-leaf-200" aria-hidden />
            </span>
            {t(`trial.${p}`)}
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * basmaflow.com's sign-up, for clinics: their own Basmaflow with a free trial.
 * No password on the form: the owner gets a 6-digit code by email and types
 * it with a new password (CodeStep), which confirms the address and opens
 * the clinic. Patients do not sign up here: their clinic adds them.
 */
export default function SignupPage() {
  const { t } = useTranslation();
  const [form, setForm] = useState<ClinicSignup>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; signIn?: boolean } | null>(null);
  const [sent, setSent] = useState<{ email: string; emailed: boolean } | null>(null);

  const set = <K extends keyof ClinicSignup>(key: K, value: ClinicSignup[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const answer = await signUpClinic({ ...form, city: form.city?.trim() || undefined, website: form.website || undefined });
      setSent({ email: answer.email, emailed: answer.emailed });
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (err instanceof ApiError && err.code === "email_taken") setError({ text: t("trial.emailTaken"), signIn: true });
      else if (err instanceof ApiError && err.status === 429) setError({ text: t("auth.tooMany") });
      else if (err instanceof ApiError && err.status === 400) setError({ text: err.message });
      else setError({ text: t("trial.failed") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell photo="/marketing/instruments.avif" panel={<TrialPanel />} width="md">
      {sent ? (
        <CodeStep
          email={sent.email}
          purpose="signup"
          emailed={sent.emailed}
          onResend={() => resendSignupEmail(sent.email)}
          onBack={() => setSent(null)}
        />
      ) : (
        <>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-600">{t("trial.eyebrow")}</p>
          <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink-950 sm:text-[2.75rem]">{t("trial.title")}</h1>
          <p className="mt-3 text-[15px] text-ink-500">{t("trial.subtitle")}</p>

          {error && (
            <AuthError>
              {error.text}{" "}
              {error.signIn && (
                <Link href="/login" className="font-semibold underline underline-offset-4">
                  {t("login.signIn")}
                </Link>
              )}
            </AuthError>
          )}

          <form className="mt-10 space-y-5" onSubmit={submit}>
            <div>
              <label htmlFor="clinic_name" className={AUTH_LABEL}>
                {t("trial.clinicName")}
              </label>
              <input
                id="clinic_name"
                value={form.clinic_name}
                onChange={(e) => set("clinic_name", e.target.value)}
                autoComplete="organization"
                required
                minLength={2}
                maxLength={120}
                className={AUTH_INPUT}
                placeholder={t("trial.clinicNamePlaceholder")}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="first_name" className={AUTH_LABEL}>
                  {t("trial.firstName")}
                </label>
                <input
                  id="first_name"
                  value={form.first_name}
                  onChange={(e) => set("first_name", e.target.value)}
                  autoComplete="given-name"
                  required
                  maxLength={60}
                  className={AUTH_INPUT}
                />
              </div>
              <div>
                <label htmlFor="last_name" className={AUTH_LABEL}>
                  {t("trial.lastName")}
                </label>
                <input
                  id="last_name"
                  value={form.last_name}
                  onChange={(e) => set("last_name", e.target.value)}
                  autoComplete="family-name"
                  required
                  maxLength={60}
                  className={AUTH_INPUT}
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className={AUTH_LABEL}>
                {t("trial.email")}
              </label>
              <input
                id="email"
                type="email"
                dir="ltr"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                autoComplete="email"
                required
                maxLength={254}
                className={`${AUTH_INPUT} rtl:text-right`}
                placeholder={t("trial.emailPlaceholder")}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="phone" className={AUTH_LABEL}>
                  {t("trial.phone")}
                </label>
                <input
                  id="phone"
                  type="tel"
                  dir="ltr"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  autoComplete="tel"
                  required
                  className={`${AUTH_INPUT} rtl:text-right`}
                  placeholder="+961 3 123 456"
                />
              </div>
              <div>
                <label htmlFor="city" className={AUTH_LABEL}>
                  {t("trial.city")} <span className="font-normal text-ink-400">{t("trial.optional")}</span>
                </label>
                <input
                  id="city"
                  value={form.city}
                  onChange={(e) => set("city", e.target.value)}
                  autoComplete="address-level2"
                  maxLength={80}
                  className={AUTH_INPUT}
                />
              </div>
            </div>

            {/* Hidden from people and screen readers; a bot that fills it is ignored. */}
            <div aria-hidden className="absolute -start-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="website">Website</label>
              <input id="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set("website", e.target.value)} />
            </div>

            <label className="flex items-start gap-3 text-sm leading-relaxed text-ink-600">
              <input
                type="checkbox"
                checked={form.accept_terms}
                onChange={(e) => set("accept_terms", e.target.checked)}
                required
                className="mt-1 h-4 w-4 shrink-0 rounded accent-ink-950"
              />
              <span>
                {t("trial.agreeStart")}{" "}
                <Link href="/terms-of-service" target="_blank" className="font-semibold text-ink-900 underline underline-offset-4">
                  {t("legal.terms")}
                </Link>{" "}
                {t("trial.agreeAnd")}{" "}
                <Link href="/privacy-policy" target="_blank" className="font-semibold text-ink-900 underline underline-offset-4">
                  {t("legal.privacy")}
                </Link>
                .
              </span>
            </label>

            <AuthSubmit busy={busy} busyLabel={t("trial.creating")}>
              {t("trial.submit")}
            </AuthSubmit>
            <p className="text-center text-xs text-ink-400">{t("trial.noCard")}</p>
          </form>

          <p className="mt-10 text-center text-sm text-ink-500">
            {t("trial.haveAccount")}{" "}
            <Link href="/login" className="font-semibold text-ink-950 underline-offset-4 hover:underline">
              {t("login.signIn")}
            </Link>
          </p>
          <p className="mt-3 text-center text-xs text-ink-400">{t("trial.patientsNote")}</p>
        </>
      )}
    </AuthShell>
  );
}
