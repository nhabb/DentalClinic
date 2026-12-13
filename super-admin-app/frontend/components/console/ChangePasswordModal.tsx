"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FaCheck, FaEye, FaEyeSlash } from "react-icons/fa";
import { Modal } from "@/components/ui/Modal";
import { ApiError, post } from "@/lib/api";
import { session, type PlatformUser } from "@/lib/auth";
import { cn } from "@/lib/utils";

/** The rules the API enforces (backend auth/dto/password-policy.ts), shown as they are met. */
const RULES: { label: string; test: (password: string) => boolean }[] = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "An uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { label: "A lowercase letter", test: (p) => /[a-z]/.test(p) },
  { label: "A digit", test: (p) => /\d/.test(p) },
];

const INPUT =
  "block h-11 w-full rounded-xl border border-ink-200 bg-white px-4 text-[15px] text-ink-900 placeholder:text-ink-400 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10";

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

  const rulesMet = RULES.every((r) => r.test(next));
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
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCodeStep ? back : close}
            className="press h-11 rounded-xl px-5 text-sm font-semibold text-ink-600 hover:bg-ink-100"
          >
            {onCodeStep ? "Back" : "Cancel"}
          </button>
          <button
            type="submit"
            form={FORM_ID}
            disabled={onCodeStep ? !canSave : !canSend}
            className="press flex h-11 items-center gap-2 rounded-xl bg-ink-950 px-5 text-sm font-semibold text-white hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
            {onCodeStep ? (saving ? "Saving…" : "Change password") : saving ? "Sending…" : "Email me a code"}
          </button>
        </div>
      }
    >
      <form id={FORM_ID} onSubmit={submit} className="space-y-4">
        {error && (
          <p role="alert" className="rounded-xl border border-brick-200 bg-brick-50 px-4 py-3 text-sm text-brick-700">
            {error}
          </p>
        )}

        {onCodeStep ? (
          <div>
            <label htmlFor="password-code" className="mb-1.5 block text-sm font-medium text-ink-700">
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
              className={cn(INPUT, "text-center font-mono text-xl tracking-[0.5em]")}
            />
            <p className="mt-2.5 text-xs text-ink-500">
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
                <label htmlFor="current-password" className="text-sm font-medium text-ink-700">
                  Current password
                </label>
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-pressed={show}
                  className="flex items-center gap-1.5 text-xs font-medium text-ink-500 hover:text-ink-900"
                >
                  {show ? <FaEyeSlash aria-hidden /> : <FaEye aria-hidden />}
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
              <label htmlFor="new-password" className="mb-1.5 block text-sm font-medium text-ink-700">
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
              <ul id="password-rules" className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5">
                {RULES.map((rule) => {
                  const met = rule.test(next);
                  return (
                    <li
                      key={rule.label}
                      className={cn("flex items-center gap-1.5 text-xs", met ? "text-leaf-700" : "text-ink-400")}
                    >
                      <span
                        className={cn(
                          "flex size-4 items-center justify-center rounded-full transition-colors",
                          met ? "bg-leaf-500 text-white" : "bg-ink-100",
                        )}
                      >
                        {met && <FaCheck className="text-[8px]" aria-hidden />}
                      </span>
                      {rule.label}
                    </li>
                  );
                })}
              </ul>
              {!differs && (
                <p className="mt-2 text-xs text-brick-600">Choose a password different from the current one.</p>
              )}
            </div>

            <div>
              <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-medium text-ink-700">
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
