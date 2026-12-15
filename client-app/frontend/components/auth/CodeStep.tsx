"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { ApiError } from "@/lib/api/request";
import { setPasswordWithCode } from "@/lib/api/password";
import { homeFor, rememberUser } from "@/lib/auth/session";
import { AUTH_LABEL, AUTH_SUBTITLE, AUTH_TITLE, AuthError, AuthSubmit } from "./AuthShell";
import { PasswordFields, passwordProblem } from "./PasswordFields";
import { ChooseClinic, isChooseClinic, signInToAccount, type AccountChoice } from "./ChooseClinic";
import { signInRefusalText } from "./sign-in-refusal";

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
  /** The password is set; the person has several clinics and picks one to open. */
  const [choices, setChoices] = useState<AccountChoice[] | null>(null);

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
      const answer = await setPasswordWithCode({ email, code, password });
      if (isChooseClinic(answer)) {
        setChoices(answer.accounts);
        setBusy(false);
        return;
      }
      router.push(homeFor(rememberUser(answer.user)));
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && (err.code === "login_blocked" || err.code === "login_locked")) {
        // The password is set, but the sign-in lock still holds until it is lifted.
        setError(`${t("auth.passwordSetTitle")}. ${signInRefusalText(err.status, err.body, t)}`);
      } else if (err instanceof ApiError && err.code === "code_locked") setError(t("auth.codeLocked"));
      else if (err instanceof ApiError && err.code === "invalid_code") setError(t("auth.invalidCode"));
      else if (err instanceof ApiError && err.status === 429) setError(t("auth.tooMany"));
      else setError(t("auth.failed"));
    }
  };

  const openClinic = async (accountId: string) => {
    setBusy(true);
    setError("");
    const result = await signInToAccount(email, password, accountId).catch(() => null);
    if (result && "user" in result) return router.push(homeFor(rememberUser(result.user)));
    setBusy(false);
    setError(result ? signInRefusalText(result.status, result.body, t) : t("login.serverUnreachable"));
  };

  if (choices) {
    return (
      <>
        <h1 className={AUTH_TITLE}>{t("auth.passwordSetTitle")}</h1>
        <p className={AUTH_SUBTITLE}>{t("auth.passwordSetSeveral")}</p>
        {error && <AuthError>{error}</AuthError>}
        <ChooseClinic accounts={choices} busy={busy} onChoose={(id) => void openClinic(id)} />
      </>
    );
  }

  return (
    <>
      <MailCheck className="h-6 w-6 text-brand-700" aria-hidden />
      <h1 className={`mt-4 ${AUTH_TITLE}`}>{t("auth.codeTitle")}</h1>
      <p className={AUTH_SUBTITLE}>
        {t("auth.codeSentTo")}{" "}
        <span className="font-semibold text-ink-950" dir="ltr">
          {email}
        </span>
      </p>
      <p className="mt-2 text-sm text-ink-500">{t("auth.checkSpam")}</p>

      {note && (
        <p role="status" className="mt-6 rounded-lg bg-ink-50 px-3.5 py-3 text-sm text-ink-700">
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
            className="block h-14 w-full rounded-lg border border-ink-300 bg-white text-center font-mono text-2xl tracking-[0.5em] text-ink-950 placeholder:text-ink-300 transition-colors hover:border-ink-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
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
          className="font-semibold text-brand-700 underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-ink-400 disabled:no-underline"
        >
          {wait > 0 ? t("auth.resendIn").replace("{n}", String(wait)) : t("auth.resend")}
        </button>
        <button type="button" onClick={onBack} className="text-ink-600 underline-offset-4 hover:text-ink-900 hover:underline">
          {t("auth.otherEmail")}
        </button>
      </div>
    </>
  );
}
