"use client";

import type { KeyboardEvent } from "react";
import { FaSearch, FaTimes } from "react-icons/fa";
import { cn } from "@/lib/utils";

/**
 * The one search box of the app: the same height, border, focus ring, icon
 * and clear button wherever something is searched (list toolbars, patient
 * pickers, Find a patient, the message log), so search reads as one thing.
 */
export function SearchInput({
  value,
  onChange,
  placeholder,
  autoFocus,
  size = "md",
  onKeyDown,
  label,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  /** lg: the page's main search (Find a patient). */
  size?: "md" | "lg";
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  /** For screen readers when there is no visible label; the placeholder otherwise. */
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("group relative min-w-0", className)}>
      <FaSearch
        aria-hidden
        className={cn(
          "pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-400 transition-colors group-focus-within:text-brand-600",
          size === "lg" ? "text-sm" : "text-[13px]",
        )}
      />
      <input
        type="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className={cn(
          "w-full rounded-xl border border-ink-200 bg-ink-50/60 ps-10 pe-10 text-ink-900 shadow-xs placeholder:text-ink-400",
          "transition focus:border-brand-400 focus:bg-card focus:outline-none focus:ring-4 focus:ring-brand-500/12",
          "[&::-webkit-search-cancel-button]:hidden",
          size === "lg" ? "h-12 text-[15px]" : "h-11 text-sm",
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="press absolute end-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-ink-400 hover:bg-ink-200/70 hover:text-ink-800"
        >
          <FaTimes className="text-[11px]" />
        </button>
      )}
    </div>
  );
}
