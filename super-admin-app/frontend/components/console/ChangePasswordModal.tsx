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
 * The signed-in platform admin changes their own password. The API answers a
 * fresh token for this tab and signs every other session of the account out.
 */
export function ChangePasswordModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const rulesMet = RULES.every((r) => r.test(next));
  const matches = confirm.length > 0 && next === confirm;
  const differs = next.length === 0 || next !== current;
  const canSave = current.length > 0 && rulesMet && matches && differs && !saving;

  const close = () => {
    setCurrent("");
    setNext("");
    setConfirm("");
    setShow(false);
    setError("");
    onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError("");
    try {
      const result = await post<{ token: string; user: PlatformUser }>("/auth/password", {
        current_password: current,
        new_password: next,
      });
      session.start(result.token, result.user);
      toast.success("Password changed. Any other signed-in sessions were signed out.");
      close();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reach the platform API");
    } finally {
      setSaving(false);
    }
  };

  const type = show ? "text" : "password";

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      title="Change password"
      description="Other places where you are signed in will be signed out."
      maxWidth="max-w-md"
      footer={
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={close}
            className="press h-11 rounded-xl px-5 text-sm font-semibold text-ink-600 hover:bg-ink-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            form={FORM_ID}
            disabled={!canSave}
            className="press flex h-11 items-center gap-2 rounded-xl bg-ink-950 px-5 text-sm font-semibold text-white hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
            {saving ? "Saving…" : "Change password"}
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
                <li key={rule.label} className={cn("flex items-center gap-1.5 text-xs", met ? "text-leaf-700" : "text-ink-400")}>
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
          {!differs && <p className="mt-2 text-xs text-brick-600">Choose a password different from the current one.</p>}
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
          {confirm.length > 0 && !matches && <p className="mt-2 text-xs text-brick-600">The two new passwords do not match.</p>}
        </div>
      </form>
    </Modal>
  );
}
