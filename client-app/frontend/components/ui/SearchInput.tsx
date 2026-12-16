"use client";

import type { KeyboardEvent } from "react";
import { FaSearch, FaTimes } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";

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
  const { t } = useTranslation();
  return (
    <div className={cn("relative min-w-0", className)}>
      <FaSearch
        aria-hidden
        className={cn(
          "pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-400",
          size === "lg" ? "text-sm" : "text-xs",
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
          "w-full rounded-lg border border-ink-200 bg-card ps-9 pe-9 text-ink-900 placeholder:text-ink-400",
          "transition-[border-color,box-shadow] duration-150 hover:border-ink-300",
          "focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15",
          "[&::-webkit-search-cancel-button]:hidden",
          size === "lg" ? "h-11 text-[15px]" : "h-10 text-sm md:h-9",
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={t("uiSearch.clear")}
          className="absolute end-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-800"
        >
          <FaTimes aria-hidden className="text-[11px]" />
        </button>
      )}
    </div>
  );
}
