import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface StatItem {
  label: string;
  value: ReactNode;
  /** One short line under the figure, e.g. "12 total · 2 new this month". */
  hint?: ReactNode;
  /** A status dot before the label. Pass it only when the figure needs attention. */
  status?: "leaf" | "honey" | "brick";
}

const DOT = { leaf: "bg-leaf-500", honey: "bg-honey-500", brick: "bg-brick-500" } as const;

/**
 * A row of figures: one bordered strip, hairlines between the figures, muted
 * labels above the numbers. Two to a row on a phone, all in one row from a
 * laptop up.
 */
export function StatStrip({ items, className }: { items: StatItem[]; className?: string }) {
  const columns =
    items.length === 3 ? "grid-cols-1 sm:grid-cols-3" : items.length === 2 ? "grid-cols-2" : "grid-cols-2 lg:grid-cols-4";
  const oddOnPhone = items.length !== 3 && items.length % 2 === 1;

  return (
    <dl className={cn("grid gap-px overflow-hidden rounded-lg border border-ink-200 bg-ink-200", columns, className)}>
      {items.map((item, i) => (
        <div
          key={item.label}
          className={cn("min-w-0 bg-card px-4 py-3", oddOnPhone && i === items.length - 1 && "col-span-2 lg:col-span-1")}
        >
          <dt className="flex items-center gap-1.5 text-[13px] text-ink-500">
            {item.status && <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", DOT[item.status])} />}
            <span className="truncate">{item.label}</span>
          </dt>
          <dd className="mt-1 truncate text-xl font-semibold tabular-nums text-ink-900 sm:text-2xl">{item.value}</dd>
          {item.hint && <dd className="mt-0.5 text-xs text-ink-500">{item.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}
