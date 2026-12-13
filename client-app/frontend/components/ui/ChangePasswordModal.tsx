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
  userId: number;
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

export default function ChangePasswordModal({ userId, onClose }: Props) {
  const { t } = useTranslation();
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!oldPassword) {
      toast.error(t("passwordChange.errCurrent"));
      return;
    }
    if (newPassword.length < 8) {
      toast.error(t("passwordChange.errLength"));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t("signup.passwordsDoNotMatch"));
      return;
    }
    if (oldPassword === newPassword) {
      toast.error(t("passwordChange.errSame"));
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch(`/api/users/${userId}/password`, {
        method: "PATCH",
        body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.message ?? t("passwordChange.errWrong"));
        return;
      }

      toast.success(t("passwordChange.done"));
      onClose();
    } catch {
      toast.error(t("passwordChange.failed"));
    } finally {
      setLoading(false);
    }
  };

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
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? t("common.saving") : t("passwordChange.save")}
          </Button>
        </div>
      }
    >
      {/* Enter in any of the boxes saves, as the Save button does. */}
      <div
        className="space-y-4"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT" && !loading) {
            e.preventDefault();
            void handleSubmit();
          }
        }}
      >
        <FormField label={t("passwordChange.current")}>
          <PasswordBox
            label={t("passwordChange.current")}
            value={oldPassword}
            onChange={setOldPassword}
            placeholder={t("passwordChange.currentPlaceholder")}
            autoComplete="current-password"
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
      </div>
    </Modal>
  );
}
