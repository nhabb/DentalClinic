"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { ApiError } from "@/lib/api/request";
import { setPasswordWithCode } from "@/lib/api/password";
import { homeFor, rememberUser } from "@/lib/auth/session";
import { AUTH_LABEL, AuthError, AuthSubmit } from "./AuthShell";
import { PasswordFields, passwordProblem } from "./PasswordFields";

const RESEND_WAIT_SECONDS = 60;

/**
 * The second step of sign-up and of "Forgot password?": the 6-digit code from
 * the email and a new password. On success the API has signed the account in
 * and this goes straight to its home (a new clinic lands in its dashboard).
 */
export function CodeStep({
  email,
  purpose,
  emailed = true,
  onResend,
  onBack,
}: {
  email: string;
  purpose: "signup" | "reset";
  /** False when the mail server did not take the first message. */
  emailed?: boolean;
  onResend: () => Promise<unknown>;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState(emailed ? "" : t("auth.notSentYet"));
  const [wait, setWait] = useState(emailed ? RESEND_WAIT_SECONDS : 0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const resend = async () => {
    setWait(RESEND_WAIT_SECONDS);
    setError("");
    try {
      await onResend();
      setNote(t("auth.resent"));
      setCode("");
    } catch (err) {
      setNote(err instanceof ApiError && err.status === 429 ? t("auth.tooMany") : t("auth.resendFailed"));
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (code.length !== 6) return setError(t("auth.codeIncomplete"));
    const problem = passwordProblem(password, confirm, t);
    if (problem) return setError(problem);
    setBusy(true);
    try {
      const { user } = await setPasswordWithCode({ email, code, password });
      router.push(homeFor(rememberUser(user)));
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.code === "code_locked") setError(t("auth.codeLocked"));
      else if (err instanceof ApiError && err.code === "invalid_code") setError(t("auth.invalidCode"));
      else if (err instanceof ApiError && err.status === 429) setError(t("auth.tooMany"));
      else setError(t("auth.failed"));
    }
  };

  return (
    <>
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-leaf-50 ring-1 ring-leaf-200">
        <MailCheck className="h-7 w-7 text-leaf-600" aria-hidden />
      </span>
      <h1 className="mt-6 font-display text-4xl font-medium tracking-tight text-ink-950">{t("auth.codeTitle")}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-600">
        {t("auth.codeSentTo")}{" "}
        <span className="font-semibold text-ink-950" dir="ltr">
          {email}
        </span>
      </p>
      <p className="mt-2 text-sm text-ink-400">{t("auth.checkSpam")}</p>

      {note && (
        <p role="status" className="mt-6 rounded-xl bg-ink-50 px-4 py-3 text-sm text-ink-700">
          {note}
        </p>
      )}
      {error && <AuthError>{error}</AuthError>}

      <form className="mt-8 space-y-5" onSubmit={submit}>
        <div>
          <label htmlFor="code" className={AUTH_LABEL}>
            {t("auth.codeLabel")}
          </label>
          <input
            id="code"
            dir="ltr"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            className="block h-14 w-full rounded-xl border border-ink-200 bg-white text-center font-mono text-2xl tracking-[0.5em] text-ink-950 placeholder:text-ink-300 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
          />
        </div>

        <PasswordFields password={password} confirm={confirm} onPassword={setPassword} onConfirm={setConfirm} />

        <AuthSubmit busy={busy} busyLabel={t("auth.saving")}>
          {purpose === "signup" ? t("auth.submitSignup") : t("auth.submitReset")}
        </AuthSubmit>
      </form>

      <div className="mt-8 flex flex-col items-center gap-3 text-sm">
        <button
          type="button"
          onClick={resend}
          disabled={wait > 0}
          className="font-semibold text-ink-800 underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-ink-400 disabled:no-underline"
        >
          {wait > 0 ? t("auth.resendIn").replace("{n}", String(wait)) : t("auth.resend")}
        </button>
        <button type="button" onClick={onBack} className="text-ink-500 underline-offset-4 hover:text-ink-900 hover:underline">
          {t("auth.otherEmail")}
        </button>
      </div>
    </>
  );
}
