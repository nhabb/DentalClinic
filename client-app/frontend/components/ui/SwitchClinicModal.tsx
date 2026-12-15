"use client";

import { useState } from "react";
import { useTranslation } from "@/lib/i18n";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/FormField";
import { fieldClass } from "@/components/ui/input";
import { homeFor, rememberUser } from "@/lib/auth/session";
import { ChooseClinic, signInToAccount, type AccountChoice } from "@/components/auth/ChooseClinic";

/**
 * "Switch clinic": open another of the person's clinic accounts. Their
 * accounts share one password, which is asked again: a session left open in
 * one clinic must not reach the others without it. The switch is a sign-in
 * naming the account, so it counts toward the lockout like any other.
 */
export function SwitchClinicModal({
  email,
  accounts,
  onClose,
}: {
  email: string;
  /** The person's other clinics (the current one left out). */
  accounts: AccountChoice[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const open = async (accountId: string) => {
    if (!password) return setError(t("passwordChange.errCurrent"));
    setBusy(true);
    setError("");
    const result = await signInToAccount(email, password, accountId).catch(() => null);
    if (result && "user" in result) {
      // A full load, so nothing cached from the other clinic stays on screen.
      window.location.href = homeFor(rememberUser(result.user));
      return;
    }
    setBusy(false);
    const status = result && "status" in result ? result.status : 0;
    setError(
      status === 401
        ? t("login.invalidCredentials")
        : status === 429 || status === 403
          ? ((result as { body?: { message?: string } }).body?.message ?? t("login.tooManyAttempts"))
          : t("login.serverUnreachable"),
    );
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={t("auth.switchClinic")}
      maxWidth="max-w-sm"
      footer={
        <div className="flex justify-end">
          <Button variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
        </div>
      }
    >
      <FormField label={t("passwordChange.current")}>
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t("passwordChange.currentPlaceholder")}
          className={fieldClass}
        />
      </FormField>
      {error && <p className="mt-3 rounded-lg border border-brick-200 bg-brick-50 px-3 py-2 text-sm text-brick-700">{error}</p>}
      <ChooseClinic accounts={accounts} busy={busy} onChoose={(id) => void open(id)} />
    </Modal>
  );
}
