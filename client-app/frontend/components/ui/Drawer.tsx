"use client";

import { type ReactNode } from "react";
import { FaTimes } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { useDialogBehavior } from "@/components/ui/useDialogBehavior";
import { useTranslation } from "@/lib/i18n";

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidth?: string;
  /** One line of context under the title. */
  description?: string;
  /** Pinned action bar at the bottom; stays reachable while the body scrolls. */
  footer?: ReactNode;
}

/**
 * Right-anchored slide-over — a lighter-weight sibling of Modal for quick
 * peeks (a patient's headline info, a record preview) that shouldn't
 * interrupt the list behind it as fully as a centered dialog does. Shares
 * Modal's focus/Escape/scroll-lock behavior via useDialogBehavior.
 */
export function Drawer({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = "max-w-md",
  description,
  footer,
}: DrawerProps) {
  const panelRef = useDialogBehavior(isOpen, onClose);
  const { t } = useTranslation();

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink-950/40 animate-in fade-in-0 duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn(
          "flex h-full w-full flex-col overflow-hidden border-s border-ink-200 bg-card shadow-xl outline-none",
          maxWidth,
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-ink-200 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-ink-900">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="-me-2 -mt-1 rounded-md p-2 text-ink-400 hover:bg-ink-100 hover:text-ink-800"
          >
            <FaTimes />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>

        {footer && (
          <div className="shrink-0 border-t border-ink-200 px-5 py-3.5 sm:px-6">{footer}</div>
        )}
      </div>
    </div>
  );
}
