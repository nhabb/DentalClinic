"use client";

import { Building2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { apiFetch } from "@/lib/api/client";
import type { SessionUser } from "@/lib/auth/session";

/**
 * One person, several clinics: an email may have an account in each clinic,
 * sharing one password. When the password fits more than one, the API asks
 * which clinic first (step "choose_clinic", no session yet) and the screen
 * signs in again naming the account. Sign-in, Google, "Forgot password?"
 * and "Switch clinic" all use this.
 */
export type AccountChoice = { account_id: string; clinic: string | null; role: string };

export type ChooseClinicAnswer = { step: "choose_clinic"; accounts: AccountChoice[] };

export const isChooseClinic = (body: unknown): body is ChooseClinicAnswer =>
  !!body && typeof body === "object" && (body as { step?: unknown }).step === "choose_clinic";

/** The built-in roles in words; a clinic's own role shows as its key. */
const ROLE_KEYS: Record<string, string> = {
  admin: "auth.roleAdmin",
  doctor: "auth.roleDoctor",
  secretary: "auth.roleSecretary",
  assistant: "auth.roleAssistant",
  patient: "auth.rolePatient",
  superadmin: "auth.rolePlatform",
};

/**
 * Signs in to one of the person's accounts with their password. Answers the
 * signed-in user, or the refusal's status and body for the screen to word.
 */
export async function signInToAccount(
  email: string,
  password: string,
  accountId: string,
): Promise<{ user: SessionUser } | { status: number; body: unknown }> {
  const res = await apiFetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password, account_id: accountId }),
  });
  const body = await res.json().catch(() => null);
  return res.ok && body?.user ? { user: body.user as SessionUser } : { status: res.status, body };
}

/** "Which clinic?": one row per clinic the person has an account in. */
export function ChooseClinic({
  accounts,
  busy = false,
  onChoose,
}: {
  accounts: AccountChoice[];
  busy?: boolean;
  onChoose: (accountId: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="mt-6 space-y-2">
      <p className="text-sm font-semibold text-ink-900">{t("auth.chooseClinic")}</p>
      {accounts.map((a) => (
        <button
          key={a.account_id}
          type="button"
          disabled={busy}
          onClick={() => onChoose(a.account_id)}
          className="flex w-full items-center gap-3 rounded-lg border border-ink-200 px-4 py-3 text-start transition-colors hover:border-brand-300 hover:bg-brand-50/50 disabled:opacity-60"
        >
          <Building2 className="h-4 w-4 shrink-0 text-ink-400" aria-hidden />
          <span className="min-w-0 flex-1 truncate font-medium text-ink-900">
            {a.clinic ?? t("auth.platformAccount")}
          </span>
          <span className="text-sm text-ink-500">{ROLE_KEYS[a.role] ? t(ROLE_KEYS[a.role]) : a.role}</span>
        </button>
      ))}
    </div>
  );
}
