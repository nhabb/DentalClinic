"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, MailCheck } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { Wordmark } from "@/components/brand/BrandMark";
import { LanguagePicker } from "@/components/marketing/LanguagePicker";
import { arabicFont } from "@/components/marketing/fonts";
import { ApiError } from "@/lib/api/request";
import { resendSignupEmail, signUpClinic, type ClinicSignup } from "@/lib/api/signup";

const INPUT =
  "block h-12 w-full rounded-xl border border-ink-200 bg-white px-4 text-[15px] text-ink-950 placeholder:text-ink-400 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10";
const LABEL = "mb-2 block text-sm font-medium text-ink-700";
const PERKS = ["perk1", "perk2", "perk3"];
const RESEND_WAIT_SECONDS = 60;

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

/** The photo half (large screens): what the trial gives, over a clinic photo. */
function TrialPanel() {
  const { t } = useTranslation();
  return (
    <aside className="relative isolate hidden overflow-hidden bg-ink-950 lg:block">
      <img src="/marketing/instruments.avif" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover saturate-[0.8]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-700/40 to-leaf-600/20 mix-blend-multiply" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950/95 via-ink-950/40 to-ink-950/50" />
      <div className="flex h-full flex-col justify-between p-12 xl:p-16">
        <Link href="/" aria-label="Basmaflow" className="w-fit">
          <Wordmark tone="light" />
        </Link>
        <div className="max-w-lg">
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
        </div>
      </div>
    </aside>
  );
}

/** After sign-up: the link is in their inbox; they may ask for it again. */
function CheckInbox({ email, emailed, onRestart }: { email: string; emailed: boolean; onRestart: () => void }) {
  const { t } = useTranslation();
  const [wait, setWait] = useState(emailed ? RESEND_WAIT_SECONDS : 0);
  const [note, setNote] = useState(emailed ? "" : t("trial.notSentYet"));

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const resend = async () => {
    setWait(RESEND_WAIT_SECONDS);
    try {
      await resendSignupEmail(email);
      setNote(t("trial.resent"));
    } catch (err) {
      setNote(err instanceof ApiError && err.status === 429 ? t("trial.tooMany") : t("trial.resendFailed"));
    }
  };

  return (
    <div className="text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-leaf-50 ring-1 ring-leaf-200">
        <MailCheck className="h-8 w-8 text-leaf-600" aria-hidden />
      </span>
      <h1 className="mt-8 font-display text-4xl font-medium tracking-tight text-ink-950">{t("trial.checkInbox")}</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-ink-600">
        {t("trial.sentTo")} <span className="font-semibold text-ink-950" dir="ltr">{email}</span>
      </p>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-600">{t("trial.openLink")}</p>
      <p className="mt-6 rounded-xl bg-ink-50 px-4 py-3 text-sm text-ink-500">{t("trial.checkSpam")}</p>
      {note && (
        <p role="status" className="mt-4 text-sm font-medium text-ink-700">
          {note}
        </p>
      )}
      <div className="mt-8 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={resend}
          disabled={wait > 0}
          className="h-11 rounded-xl border border-ink-200 px-5 text-sm font-semibold text-ink-800 transition-colors hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {wait > 0 ? t("trial.resendIn").replace("{n}", String(wait)) : t("trial.resend")}
        </button>
        <button type="button" onClick={onRestart} className="text-sm text-ink-500 underline-offset-4 hover:text-ink-900 hover:underline">
          {t("trial.otherEmail")}
        </button>
      </div>
    </div>
  );
}

/**
 * basmaflow.com's sign-up, for clinics: their own Basmaflow with a free trial.
 * No password here; the owner sets it from the emailed link, which confirms
 * the address. Patients do not sign up here: their clinic adds them.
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
      else if (err instanceof ApiError && err.status === 429) setError({ text: t("trial.tooMany") });
      else if (err instanceof ApiError && err.status === 400) setError({ text: err.message });
      else setError({ text: t("trial.failed") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`marketing min-h-screen bg-white lg:grid lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] ${arabicFont.variable}`}>
      <TrialPanel />

      <main className="flex min-h-screen flex-col px-6 py-7 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="Basmaflow" className="lg:invisible">
            <Wordmark tone="dark" />
          </Link>
          <LanguagePicker tone="onLight" />
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          {sent ? (
            <CheckInbox email={sent.email} emailed={sent.emailed} onRestart={() => setSent(null)} />
          ) : (
            <>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-600">{t("trial.eyebrow")}</p>
              <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink-950 sm:text-[2.75rem]">{t("trial.title")}</h1>
              <p className="mt-3 text-[15px] text-ink-500">{t("trial.subtitle")}</p>

              {error && (
                <p role="alert" className="mt-8 rounded-xl border border-brick-200 bg-brick-50 px-4 py-3 text-sm text-brick-700">
                  {error.text}{" "}
                  {error.signIn && (
                    <Link href="/login" className="font-semibold underline underline-offset-4">
                      {t("login.signIn")}
                    </Link>
                  )}
                </p>
              )}

              <form className="mt-10 space-y-5" onSubmit={submit}>
                <div>
                  <label htmlFor="clinic_name" className={LABEL}>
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
                    className={INPUT}
                    placeholder={t("trial.clinicNamePlaceholder")}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="first_name" className={LABEL}>
                      {t("trial.firstName")}
                    </label>
                    <input
                      id="first_name"
                      value={form.first_name}
                      onChange={(e) => set("first_name", e.target.value)}
                      autoComplete="given-name"
                      required
                      maxLength={60}
                      className={INPUT}
                    />
                  </div>
                  <div>
                    <label htmlFor="last_name" className={LABEL}>
                      {t("trial.lastName")}
                    </label>
                    <input
                      id="last_name"
                      value={form.last_name}
                      onChange={(e) => set("last_name", e.target.value)}
                      autoComplete="family-name"
                      required
                      maxLength={60}
                      className={INPUT}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className={LABEL}>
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
                    className={`${INPUT} rtl:text-right`}
                    placeholder={t("trial.emailPlaceholder")}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="phone" className={LABEL}>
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
                      className={`${INPUT} rtl:text-right`}
                      placeholder="+961 3 123 456"
                    />
                  </div>
                  <div>
                    <label htmlFor="city" className={LABEL}>
                      {t("trial.city")} <span className="font-normal text-ink-400">{t("trial.optional")}</span>
                    </label>
                    <input
                      id="city"
                      value={form.city}
                      onChange={(e) => set("city", e.target.value)}
                      autoComplete="address-level2"
                      maxLength={80}
                      className={INPUT}
                    />
                  </div>
                </div>

                {/* Hidden from people and screen readers; a bot that fills it is ignored. */}
                <div aria-hidden className="absolute -start-[9999px] h-px w-px overflow-hidden">
                  <label htmlFor="website">Website</label>
                  <input
                    id="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(e) => set("website", e.target.value)}
                  />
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

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink-950 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(19_24_35/0.7)] transition-colors hover:bg-ink-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      {t("trial.creating")}
                    </>
                  ) : (
                    t("trial.submit")
                  )}
                </button>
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
        </div>

        <p className="text-center text-xs text-ink-400">© {new Date().getFullYear()} Basmaflow</p>
      </main>
    </div>
  );
}
