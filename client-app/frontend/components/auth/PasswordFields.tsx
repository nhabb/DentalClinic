"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { AUTH_INPUT, AUTH_LABEL } from "./AuthShell";
import { CapsLockNote, useCapsLock } from "./CapsLockNote";

export const MIN_PASSWORD = 8;

/** Says what is wrong with a new password and its repetition, or null when they are fine. */
export function passwordProblem(password: string, confirm: string, t: (key: string) => string): string | null {
  if (password.length < MIN_PASSWORD) return t("auth.tooShort");
  if (password !== confirm) return t("auth.mismatch");
  return null;
}

/** A new password typed twice, with one switch to show both. */
export function PasswordFields({
  password,
  confirm,
  onPassword,
  onConfirm,
}: {
  password: string;
  confirm: string;
  onPassword: (value: string) => void;
  onConfirm: (value: string) => void;
}) {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);
  const { capsLockOn, handlers: capsLock } = useCapsLock();
  const type = show ? "text" : "password";
  return (
    <>
      <div>
        <label htmlFor="new-password" className={AUTH_LABEL}>
          {t("auth.newPassword")}
        </label>
        <div className="relative">
          <input
            id="new-password"
            type={type}
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD}
            maxLength={128}
            value={password}
            onChange={(e) => onPassword(e.target.value)}
            {...capsLock}
            className={`${AUTH_INPUT} pe-11`}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? t("login.hidePassword") : t("login.showPassword")}
            aria-pressed={show}
            className="absolute inset-y-0 end-0 flex w-11 items-center justify-center rounded-e-lg text-ink-400 transition-colors hover:text-ink-800"
          >
            {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
        </div>
        <CapsLockNote on={capsLockOn} />
        <p className="mt-1.5 text-xs text-ink-500">{t("auth.passwordHint")}</p>
      </div>
      <div>
        <label htmlFor="confirm-password" className={AUTH_LABEL}>
          {t("auth.confirmPassword")}
        </label>
        <input
          id="confirm-password"
          type={type}
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          maxLength={128}
          value={confirm}
          onChange={(e) => onConfirm(e.target.value)}
          {...capsLock}
          className={AUTH_INPUT}
        />
      </div>
    </>
  );
}
