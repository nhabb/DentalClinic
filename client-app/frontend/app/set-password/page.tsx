"use client";

// Landing page for the one-time "set your password" link emailed to staff and
// patients whose account was created by the clinic (backend AccountSetupService).
//   GET  /api/auth/set-password/validate?token=…  → { valid, first_name, email }
//   POST /api/auth/set-password { token, password } → signs the account in

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { ApiError } from "@/lib/api/request";
import { setPasswordWithLink, validateSetupLink } from "@/lib/api/password";
import { homeFor, rememberUser } from "@/lib/auth/session";
import { AuthError, AuthShell, AuthSubmit, BrandPanel } from "@/components/auth/AuthShell";
import { PasswordFields, passwordProblem } from "@/components/auth/PasswordFields";

function SetPasswordForm() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const router = useRouter();
  const { t } = useTranslation();

  const [state, setState] = useState<"checking" | "invalid" | "ready">("checking");
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) {
      setState("invalid");
      return;
    }
    let cancelled = false;
    validateSetupLink(token)
      .then((d) => {
        if (cancelled) return;
        if (!d.valid) return setState("invalid");
        setFirstName(d.first_name ?? "");
        setEmail(d.email ?? "");
        setState("ready");
      })
      .catch(() => !cancelled && setState("invalid"));
    return () => {
      cancelled = true;
    };
  }, [token]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const problem = passwordProblem(password, confirm, t);
    if (problem) return setError(problem);
    setBusy(true);
    try {
      const { user } = await setPasswordWithLink(token, password);
      router.push(homeFor(rememberUser(user)));
    } catch (err) {
      setBusy(false);
      setError(err instanceof ApiError && err.status === 400 ? t("setPassword.invalidTitle") : t("setPassword.failed"));
    }
  };

  return (
    <AuthShell photo="/marketing/instruments.avif" panel={<BrandPanel />}>
      <h1 className="font-display text-4xl font-medium tracking-tight text-ink-950 sm:text-[2.75rem]">{t("setPassword.title")}</h1>

      {state === "checking" && <p className="mt-4 text-[15px] text-ink-500">{t("setPassword.checking")}</p>}

      {state === "invalid" && (
        <>
          <div className="mt-8 flex items-start gap-3 rounded-xl border border-honey-200 bg-honey-50 px-4 py-3 text-sm text-honey-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">{t("setPassword.invalidTitle")}</p>
              <p className="mt-1">{t("setPassword.invalidDesc")}</p>
            </div>
          </div>
          <Link
            href="/forgot-password"
            className="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-ink-950 text-[15px] font-semibold text-white transition-colors hover:bg-ink-800"
          >
            {t("setPassword.getCode")}
          </Link>
          <p className="mt-6 text-center text-sm">
            <Link href="/login" className="font-semibold text-ink-950 underline-offset-4 hover:underline">
              {t("auth.backToLogin")}
            </Link>
          </p>
        </>
      )}

      {state === "ready" && (
        <>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
            {firstName ? `${t("setPassword.hello")} ${firstName}. ` : ""}
            {t("setPassword.subtitle")}
          </p>
          {email && (
            <p className="mt-1 text-[15px] font-semibold text-ink-950" dir="ltr">
              {email}
            </p>
          )}
          {error && <AuthError>{error}</AuthError>}
          <form className="mt-10 space-y-5" onSubmit={submit}>
            <PasswordFields password={password} confirm={confirm} onPassword={setPassword} onConfirm={setConfirm} />
            <AuthSubmit busy={busy} busyLabel={t("auth.saving")}>
              {t("setPassword.submit")}
            </AuthSubmit>
          </form>
        </>
      )}
    </AuthShell>
  );
}

export default function SetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <SetPasswordForm />
    </Suspense>
  );
}
