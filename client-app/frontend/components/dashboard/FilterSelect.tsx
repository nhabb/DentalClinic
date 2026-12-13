"use client";

/**
 * Compact dropdown filter for the analytics pages. Built on the Radix
 * popover (focus trap, Escape, outside-click) with a listbox inside; a
 * search box appears once the list is long.
 */

import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { FaCheck, FaChevronDown } from "react-icons/fa";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export interface FilterOption {
  value: string;
  label: string;
  hint?: string;
  disabled?: boolean;
}

const SEARCH_THRESHOLD = 8;

export function FilterSelect({ label, value, options, onChange, className }: {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLUListElement>(null);
  const current = options.find((o) => o.value === value);
  const searchable = options.length > SEARCH_THRESHOLD;
  const searchId = `filter-search-${label.replace(/\s+/g, "-").toLowerCase()}`;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q) || o.hint?.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  // Arrow keys move between enabled options; Home/End jump to the ends.
  const onListKeyDown = (e: KeyboardEvent) => {
    const buttons = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
    if (buttons.length === 0) return;
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const to =
      e.key === "ArrowDown" ? Math.min(buttons.length - 1, i + 1)
      : e.key === "ArrowUp" ? Math.max(0, i - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? buttons.length - 1
      : null;
    if (to === null) return;
    e.preventDefault();
    buttons[to].focus();
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-haspopup="listbox"
          className={cn(
            "group inline-flex h-9 min-w-0 items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 text-start text-[13px] hover:border-ink-300 focus-visible:outline-2 focus-visible:outline-brand-400 data-[state=open]:border-brand-500",
            className,
          )}
        >
          <span className="shrink-0 text-ink-500">{label}</span>
          <span className="min-w-0 flex-1 truncate font-medium text-ink-900">{current?.label ?? "—"}</span>
          <FaChevronDown className="shrink-0 text-[10px] text-ink-400 group-data-[state=open]:rotate-180" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-56 rounded-lg border-ink-200 bg-white p-1 shadow-md"
        onOpenAutoFocus={(e) => {
          // Land on the search box, else the selected option.
          e.preventDefault();
          requestAnimationFrame(() => {
            const target = searchable
              ? document.getElementById(searchId)
              : listRef.current?.querySelector<HTMLButtonElement>("[aria-selected=true]") ?? listRef.current?.querySelector("button");
            (target as HTMLElement | null)?.focus();
          });
        }}
      >
        {searchable && (
          <input
            id={searchId}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                listRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
              }
            }}
            placeholder={t("adminDashboard.home.searchPlaceholder")}
            aria-label={`${t("adminDashboard.home.searchPlaceholder")} ${label}`}
            className="mb-1 h-8 w-full rounded-md border border-ink-200 bg-white px-2 text-[13px] outline-none focus:border-brand-500"
          />
        )}
        <ul ref={listRef} role="listbox" aria-label={label} onKeyDown={onListKeyDown} className="max-h-72 overflow-y-auto">
          {visible.length === 0 && <li className="px-2.5 py-2 text-[13px] text-ink-500">{t("adminDashboard.home.noMatches")}</li>}
          {visible.map((o) => {
            const selected = o.value === value;
            return (
              <li key={o.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  disabled={o.disabled}
                  onClick={() => pick(o.value)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-start text-[13px] focus-visible:bg-ink-100 focus-visible:outline-none",
                    selected ? "bg-brand-50 font-medium text-ink-900" : "text-ink-700 hover:bg-ink-50",
                    o.disabled && "cursor-not-allowed opacity-40 hover:bg-transparent",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{o.label}</span>
                  {o.hint && <span className="shrink-0 text-xs text-ink-500">{o.hint}</span>}
                  <FaCheck className={cn("shrink-0 text-[10px] text-brand-600", !selected && "invisible")} />
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
