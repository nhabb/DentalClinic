"use client";

import { type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDialogBehavior } from "@/components/ui/useDialogBehavior";

interface ModalProps {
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
 * Shared dialog. The panel never grows past the viewport: the title stays
 * pinned and the body scrolls, so long forms keep their footer buttons
 * reachable. While open it locks the page behind it and parks focus inside,
 * so Tab cannot wander off into the obscured page. It is drawn into <body>,
 * so no ancestor with a transform or filter can clip it. On a phone it is a
 * sheet along the bottom edge.
 */
export function Modal({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = "max-w-lg",
  description,
  footer,
}: ModalProps) {
  const panelRef = useDialogBehavior(isOpen, onClose);

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4 dark:bg-black/60"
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
          "flex max-h-[92vh] w-full flex-col overflow-hidden border border-ink-200 bg-card shadow-xl outline-none",
          "rounded-t-lg sm:rounded-lg",
          maxWidth,
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-ink-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-ink-900">{title}</h2>
            {description && <p className="mt-0.5 text-[13px] text-ink-500">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-me-1.5 -mt-0.5 rounded-md p-1.5 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-800"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer && <div className="shrink-0 border-t border-ink-200 px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
