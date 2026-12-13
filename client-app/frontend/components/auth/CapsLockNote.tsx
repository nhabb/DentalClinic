"use client";

import { useState } from "react";
import { useTranslation } from "@/lib/i18n";

/**
 * Whether Caps Lock is on, read from the keys typed in a password field: the
 * usual reason a right password is refused. Spread `handlers` on the input.
 */
export function useCapsLock() {
  const [on, setOn] = useState(false);
  const read = (e: React.KeyboardEvent) => setOn(e.getModifierState?.("CapsLock") ?? false);
  return { capsLockOn: on, handlers: { onKeyDown: read, onKeyUp: read, onBlur: () => setOn(false) } };
}

/** The line under a password field while Caps Lock is on. */
export function CapsLockNote({ on }: { on: boolean }) {
  const { t } = useTranslation();
  if (!on) return null;
  return (
    <p role="status" className="mt-1.5 text-sm font-medium text-honey-800">
      {t("login.capsLock")}
    </p>
  );
}
