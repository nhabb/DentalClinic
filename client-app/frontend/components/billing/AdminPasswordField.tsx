"use client";

import { FaLock } from "react-icons/fa";
import { FormField, inputClass } from "@/components/ui/FormField";

/**
 * The clinic admin's own password, asked again when money already received
 * moves: cancelling or replacing an invoice that has money on it. Who counts
 * as an admin is the API's rule alone; the field is shown to everyone and the
 * API's refusal is repeated in place.
 */
export function AdminPasswordField({
  value,
  onChange,
  onEnter,
}: {
  value: string;
  onChange: (value: string) => void;
  onEnter?: () => void;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-ink-200 bg-ink-50/60 px-3 py-3">
      <p className="flex items-start gap-2 text-xs text-ink-700">
        <FaLock className="mt-0.5 shrink-0 text-ink-400" aria-hidden />
        <span>
          Money already received on this invoice moves, so this is a clinic admin&apos;s act. It is written to
          the audit log under your name.
        </span>
      </p>
      <FormField label="Your password (clinic admin) *">
        <input
          type="password"
          autoComplete="current-password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onEnter?.();
          }}
          placeholder="Re-enter your password to confirm"
          className={inputClass}
        />
      </FormField>
    </div>
  );
}
