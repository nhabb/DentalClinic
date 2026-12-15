"use client";

import { useState } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api/client";
import { useTranslation } from "@/lib/i18n";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/FormField";
import { fieldClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Props = {
  /** Kept for the callers; the API changes the signed-in person's own password. */
  userId?: number;
  onClose: () => void;
};

/** A password box with a show / hide button at its end. */
function PasswordBox({
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
}) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input
        type={shown ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        autoComplete={autoComplete}
        className={cn(fieldClass, "pe-11")}
      />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? t("login.hidePassword") : t("login.showPassword")}
        title={shown ? t("login.hidePassword") : t("login.showPassword")}
        className="absolute end-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-ink-400 hover:text-ink-700"
      >
        {shown ? <FaEyeSlash aria-hidden /> : <FaEye aria-hidden />}
      </button>
    </div>
  );
}

/** The rule the API holds a new password to (ChangePasswordWithCodeDto). */
const STRONG_ENOUGH = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;

/**
 * Changing your own password, in two steps (the owner's rule: a credential
 * changes only with an emailed code): the current password emails a 6-digit
 * code; the code and the new password save it. Every other device of the
 * account is signed out; this one stays signed in.
 */
export default function ChangePasswordModal({ onClose }: Props) {
  const { t } = useTranslation();
  const [oldPassword, setOldPassword] = useState("");
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const apiError = async (res: Response, fallback: string) => {
    const err = await res.json().catch(() => ({}));
    return (Array.isArray(err.message) ? err.message.join(", ") : err.message) || fallback;
  };

  const sendCode = async () => {
    if (!oldPassword) return toast.error(t("passwordChange.errCurrent"));
    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/password/change/code", {
        method: "POST",
        body: JSON.stringify({ current_password: oldPassword }),
      });
      if (!res.ok) return toast.error(await apiError(res, t("passwordChange.errWrong")));
      const body = await res.json();
      setCodeSentTo(body.email_hint ?? "");
      setCode("");
    } catch {
      toast.error(t("passwordChange.failed"));
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    if (!/^\d{6}$/.test(code.trim())) return toast.error(t("passwordChange.errCode"));
    if (newPassword.length < 8) return toast.error(t("passwordChange.errLength"));
    if (!STRONG_ENOUGH.test(newPassword)) return toast.error(t("passwordChange.errRule"));
    if (newPassword !== confirmPassword) return toast.error(t("signup.passwordsDoNotMatch"));
    if (oldPassword === newPassword) return toast.error(t("passwordChange.errSame"));

    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/password/change", {
        method: "POST",
        body: JSON.stringify({ current_password: oldPassword, code: code.trim(), new_password: newPassword }),
      });
      if (!res.ok) return toast.error(await apiError(res, t("passwordChange.failed")));
      toast.success(t("passwordChange.doneOthers"));
      onClose();
    } catch {
      toast.error(t("passwordChange.failed"));
    } finally {
      setLoading(false);
    }
  };

  const onCodeStep = codeSentTo !== null;
  const submit = onCodeStep ? save : sendCode;

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={t("common.changePassword")}
      maxWidth="max-w-sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button onClick={() => void submit()} disabled={loading}>
            {loading ? t("common.saving") : onCodeStep ? t("passwordChange.save") : t("passwordChange.sendCode")}
          </Button>
        </div>
      }
    >
      {/* Enter in any of the boxes does what the main button does. */}
      <div
        className="space-y-4"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT" && !loading) {
            e.preventDefault();
            void submit();
          }
        }}
      >
        {!onCodeStep ? (
          <FormField label={t("passwordChange.current")}>
            <PasswordBox
              label={t("passwordChange.current")}
              value={oldPassword}
              onChange={setOldPassword}
              placeholder={t("passwordChange.currentPlaceholder")}
              autoComplete="current-password"
            />
          </FormField>
        ) : (
          <>
            <p className="text-sm text-ink-600">
              {t("passwordChange.codeSentTo").replace("{email}", codeSentTo || "")}{" "}
              <button
                type="button"
                className="font-medium text-brand-700 underline-offset-4 hover:underline"
                disabled={loading}
                onClick={() => void sendCode()}
              >
                {t("passwordChange.resend")}
              </button>
            </p>
            <FormField label={t("passwordChange.code")}>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder={t("passwordChange.codePlaceholder")}
                aria-label={t("passwordChange.code")}
                className={cn(fieldClass, "tracking-[0.3em]")}
              />
            </FormField>
            <FormField label={t("passwordChange.new")}>
              <PasswordBox
                label={t("passwordChange.new")}
                value={newPassword}
                onChange={setNewPassword}
                placeholder={t("passwordChange.newPlaceholder")}
                autoComplete="new-password"
              />
            </FormField>
            <FormField label={t("passwordChange.repeat")}>
              <PasswordBox
                label={t("passwordChange.repeat")}
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder={t("passwordChange.repeat")}
                autoComplete="new-password"
              />
            </FormField>
          </>
        )}
      </div>
    </Modal>
  );
}
