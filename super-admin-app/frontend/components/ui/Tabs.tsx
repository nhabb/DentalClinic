"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: ReactNode;
  /** Live count, shown as muted figures after the label. */
  count?: number;
  /** Draws attention without a number, e.g. unsaved changes on that tab. */
  dot?: boolean;
  disabled?: boolean;
}

interface TabsProps<T extends string> {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /**
   * "underline": a page's sections, on a hairline (a clinic's tabs).
   * "pill":      a small segmented switch for a toolbar.
   */
  variant?: "underline" | "pill";
  /** Accessible name for the tablist, e.g. "Patient record sections". */
  label: string;
  className?: string;
}

/**
 * Keyboard-operable tabs.
 *
 * Arrow keys move between tabs (wrapping at the ends), Home/End jump to the
 * first/last, and only the selected tab is in the tab order — that is the
 * ARIA tabs pattern, and it means a keyboard user tabs *into* the strip once
 * and then arrows across it rather than tabbing through every tab.
 *
 * On narrow screens the strip scrolls horizontally instead of wrapping into
 * a second row.
 *
 * Panels should be rendered by the caller with:
 *   <div role="tabpanel" id={`panel-${value}`} aria-labelledby={`tab-${value}`}>
 */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  variant = "underline",
  label,
  className,
}: TabsProps<T>) {
  const stripRef = useRef<HTMLDivElement>(null);

  const focusTab = (id: T) => {
    onChange(id);
    // Let React commit the selection before we move focus to the new tab.
    requestAnimationFrame(() => {
      stripRef.current
        ?.querySelector<HTMLButtonElement>(`[data-tab-id="${id}"]`)
        ?.focus({ preventScroll: false });
    });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const enabled = items.filter((i) => !i.disabled);
    if (enabled.length === 0) return;
    const current = enabled.findIndex((i) => i.id === value);

    const step = (delta: number) => {
      e.preventDefault();
      const next = enabled[(current + delta + enabled.length) % enabled.length];
      focusTab(next.id);
    };

    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        step(1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        step(-1);
        break;
      case "Home":
        e.preventDefault();
        focusTab(enabled[0].id);
        break;
      case "End":
        e.preventDefault();
        focusTab(enabled[enabled.length - 1].id);
        break;
    }
  };

  const isPill = variant === "pill";

  return (
    <div
      ref={stripRef}
      role="tablist"
      aria-label={label}
      aria-orientation="horizontal"
      onKeyDown={onKeyDown}
      className={cn(
        "no-scrollbar flex items-center overflow-x-auto",
        isPill
          ? "w-fit max-w-full gap-0.5 rounded-md border border-ink-200 bg-ink-100 p-0.5"
          : // The hairline is an inset shadow so the current tab's own 2px border can sit on it.
            "gap-5 shadow-[inset_0_-1px_0_var(--color-ink-200)]",
        className,
      )}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            data-tab-id={item.id}
            aria-selected={active}
            aria-controls={`panel-${item.id}`}
            tabIndex={active ? 0 : -1}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            className={cn(
              "relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium transition-colors",
              "disabled:pointer-events-none disabled:opacity-40",
              isPill
                ? cn(
                    "h-7 rounded-sm px-2.5 text-[13px]",
                    active ? "bg-card text-ink-900 ring-1 ring-ink-200" : "text-ink-600 hover:text-ink-900",
                  )
                : cn(
                    "h-10 border-b-2",
                    active ? "border-brand-600 text-ink-900" : "border-transparent text-ink-500 hover:text-ink-900",
                  ),
            )}
          >
            {item.icon && (
              <span aria-hidden className="inline-flex [&>svg]:size-4">
                {item.icon}
              </span>
            )}
            {item.label}

            {/* A count is plain muted figures, not a bubble. */}
            {item.count !== undefined && (
              <span className={cn("tabular-nums", active ? "text-ink-500" : "text-ink-400")}>{item.count}</span>
            )}

            {item.dot && !active && <span aria-hidden className="size-1.5 rounded-full bg-honey-500" />}
          </button>
        );
      })}
    </div>
  );
}
