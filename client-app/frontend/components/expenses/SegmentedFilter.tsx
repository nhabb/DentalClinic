"use client";

import { cn } from "@/lib/utils";
import { toolbarSegmentWrapClass } from "@/components/ui/ListToolbar";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  /** Shown after the label, muted, only when above zero. */
  count?: number;
}

/**
 * A short status switch that sits on the toolbar's one row, beside the
 * search and the selects (ListToolbar's own groups start a second row).
 */
export function SegmentedFilter<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className={toolbarSegmentWrapClass} role="group" aria-label={label}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-[13px] font-medium transition-colors",
              active ? "bg-card text-ink-900 ring-1 ring-ink-200" : "text-ink-500 hover:text-ink-900",
            )}
          >
            {o.label}
            {o.count !== undefined && o.count > 0 && (
              <span className="text-xs tabular-nums text-ink-400">{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
