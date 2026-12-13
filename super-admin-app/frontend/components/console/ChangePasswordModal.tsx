"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { ErrorNote } from "@/components/console/ErrorNote";
import { meetsPasswordRules, PasswordRules } from "@/components/console/PasswordRules";
import { ApiError, post } from "@/lib/api";
import { session, type PlatformUser } from "@/lib/auth";
import { cn } from "@/lib/utils";

const INPUT = fieldClass;
const LABEL = "mb-1.5 block text-[13px] font-medium text-ink-700";

const FORM_ID = "change-password-form";

/**
 * The signed-in platform admin changes their own password in two steps: the
 * current and new passwords, then the 6-digit code the API emails to the
 * account. The API answers a fresh token for this tab and signs every other
 * session of the account out.
 */
export function ChangePasswordModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  /** Where the code went; set once it is sent, which moves the dialog to the code step. */
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const rulesMet = meetsPasswordRules(next);
  const matches = confirm.length > 0 && next === confirm;
  const differs = next.length === 0 || next !== current;
  const canSend = current.length > 0 && rulesMet && matches && differs && !saving;
  const canSave = /^\d{6}$/.test(code) && !saving;

  const close = () => {
    setCurrent("");
    setNext("");
    setConfirm("");
    setShow(false);
    setSentTo(null);
    setCode("");
    setError("");
    onClose();
  };

  /** Runs one call with the spinner and the error box. */
  const run = async (call: () => Promise<void>) => {
    setSaving(true);
    setError("");
    try {
      await call();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reach the platform API");
    } finally {
      setSaving(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      const result = await post<{ email: string }>("/auth/password/code", { current_password: current });
      setCode("");
      setSentTo(result.email);
    });

  /** Back to the passwords, to fix one before asking for a new code. */
  const back = () => {
    setSentTo(null);
    setError("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (sentTo === null) {
      if (canSend) void sendCode();
      return;
    }
    if (!canSave) return;
    void run(async () => {
      const result = await post<{ token: string; user: PlatformUser }>("/auth/password", {
        current_password: current,
        new_password: next,
        code,
      });
      session.start(result.token, result.user);
      toast.success("Password changed. Sign in with the new one from now on; other sessions were signed out.");
      close();
    });
  };

  const type = show ? "text" : "password";
  const onCodeStep = sentTo !== null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      title="Change password"
      description={
        onCodeStep
          ? "Enter the code we emailed you to confirm the change."
          : "We email you a code to confirm. Other places where you are signed in will be signed out."
      }
      maxWidth="max-w-md"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCodeStep ? back : close}>
            {onCodeStep ? "Back" : "Cancel"}
          </Button>
          <Button type="submit" form={FORM_ID} disabled={onCodeStep ? !canSave : !canSend}>
            {onCodeStep ? (saving ? "Saving…" : "Change password") : saving ? "Sending…" : "Email me a code"}
          </Button>
        </div>
      }
    >
      <form id={FORM_ID} onSubmit={submit} className="space-y-4">
        {error && <ErrorNote message={error} />}

        {onCodeStep ? (
          <div>
            <label htmlFor="password-code" className={LABEL}>
              Code from your email
            </label>
            <input
              id="password-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className={cn(INPUT, "h-11 text-center font-mono text-xl tracking-[0.5em]")}
            />
            <p className="mt-2 text-xs text-ink-500">
              Sent to <span className="font-medium text-ink-700">{sentTo}</span>. It works for 15 minutes.{" "}
              <button
                type="button"
                onClick={() => void sendCode()}
                disabled={saving}
                className="font-medium text-brand-700 underline-offset-2 hover:underline disabled:opacity-50"
              >
                Send a new code
              </button>
            </p>
          </div>
        ) : (
          <>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="current-password" className="text-[13px] font-medium text-ink-700">
                  Current password
                </label>
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-pressed={show}
                  className="flex items-center gap-1.5 text-xs font-medium text-ink-500 hover:text-ink-900"
                >
                  {show ? <EyeOff aria-hidden className="size-3.5" /> : <Eye aria-hidden className="size-3.5" />}
                  {show ? "Hide passwords" : "Show passwords"}
                </button>
              </div>
              <input
                id="current-password"
                type={type}
                autoComplete="current-password"
                required
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                className={INPUT}
              />
            </div>

            <div>
              <label htmlFor="new-password" className={LABEL}>
                New password
              </label>
              <input
                id="new-password"
                type={type}
                autoComplete="new-password"
                required
                value={next}
                onChange={(e) => setNext(e.target.value)}
                aria-describedby="password-rules"
                className={INPUT}
              />
              <PasswordRules password={next} id="password-rules" />
              {!differs && (
                <p className="mt-2 text-xs text-brick-600">Choose a password different from the current one.</p>
              )}
            </div>

            <div>
              <label htmlFor="confirm-password" className={LABEL}>
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type={type}
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={INPUT}
              />
              {confirm.length > 0 && !matches && (
                <p className="mt-2 text-xs text-brick-600">The two new passwords do not match.</p>
              )}
            </div>
          </>
        )}
      </form>
    </Modal>
  );
}
