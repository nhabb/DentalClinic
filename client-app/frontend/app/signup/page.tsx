"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "@/lib/i18n";
import { ApiError } from "@/lib/api/request";
import { resendSignupEmail, signUpClinic, type ClinicSignup } from "@/lib/api/signup";
import { AUTH_INPUT, AUTH_LABEL, AUTH_SUBTITLE, AUTH_TITLE, AuthError, AuthShell, AuthSubmit } from "@/components/auth/AuthShell";
import { CodeStep } from "@/components/auth/CodeStep";
import { ProductPreview } from "@/components/auth/ProductPreview";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { EmailMenu } from "@/components/ui/EmailMenu";
import { CONTACT, whatsappHref } from "@/components/marketing/site";
import { useSignupsOpen } from "@/lib/useSignupsOpen";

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
  // Sign-ups are opened by a platform admin in the console; closed, the page offers a way to reach us.
  const open = useSignupsOpen();
  const [closedNow, setClosedNow] = useState(false);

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
      if (err instanceof ApiError && err.code === "signup_closed") setClosedNow(true);
      else if (err instanceof ApiError && err.code === "email_taken") setError({ text: t("trial.emailTaken"), signIn: true });
      else if (err instanceof ApiError && err.status === 429) setError({ text: t("auth.tooMany") });
      else if (err instanceof ApiError && err.status === 400) setError({ text: err.message });
      else setError({ text: t("trial.failed") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell width="md" aside={<ProductPreview />}>
      {sent ? (
        <CodeStep
          email={sent.email}
          purpose="signup"
          emailed={sent.emailed}
          onResend={() => resendSignupEmail(sent.email)}
          onBack={() => setSent(null)}
        />
      ) : open === null ? (
        <LoadingSpinner />
      ) : open === false || closedNow ? (
        <SignupsClosed />
      ) : (
        <>
          <h1 className={AUTH_TITLE}>{t("trial.title")}</h1>
          <p className={AUTH_SUBTITLE}>{t("trial.subtitle")}</p>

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

          <form className="mt-8 space-y-5" onSubmit={submit}>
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
                  {t("trial.city")} <span className="font-normal text-ink-500">{t("trial.optional")}</span>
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
                className="mt-1 h-4 w-4 shrink-0 rounded accent-brand-700"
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
            <p className="text-center text-xs text-ink-500">{t("trial.next")}</p>
          </form>

          <p className="mt-8 border-t border-ink-200 pt-6 text-center text-sm text-ink-600">
            {t("trial.haveAccount")}{" "}
            <Link href="/login" className="font-semibold text-brand-700 underline-offset-4 hover:underline">
              {t("login.signIn")}
            </Link>
          </p>
          <p className="mt-3 text-center text-xs text-ink-500">{t("trial.patientsNote")}</p>
        </>
      )}
    </AuthShell>
  );
}

/** While sign-ups are closed: why, and the way to reach us (WhatsApp when a number is set, else email). */
function SignupsClosed() {
  const { t } = useTranslation();
  const whatsapp = whatsappHref(t("marketing.cta.whatsappMessage"));
  const button =
    "inline-flex h-11 items-center justify-center rounded-lg bg-ink-950 px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-800";
  return (
    <>
      <h1 className={AUTH_TITLE}>{t("trial.closedTitle")}</h1>
      <p className={AUTH_SUBTITLE}>{t("trial.closedText")}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        {whatsapp ? (
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={button}>
            {t("trial.closedContact")}
          </a>
        ) : (
          <EmailMenu to={CONTACT.email} subject={t("marketing.cta.emailSubject")} className={button}>
            {t("trial.closedContact")}
          </EmailMenu>
        )}
      </div>
      <p className="mt-8 text-sm text-ink-600">
        {t("trial.haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-ink-950 underline underline-offset-4">
          {t("login.signIn")}
        </Link>
      </p>
    </>
  );
}
