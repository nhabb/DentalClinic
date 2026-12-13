import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface FigureLineItem {
  label: string;
  value: ReactNode;
}

/**
 * A few figures in one quiet line: a muted label, the number, a hairline
 * between them. For figures that sit beside a list rather than lead the page
 * (the day's appointments, the rooms board).
 */
export function FigureLine({ items, className }: { items: FigureLineItem[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <dl className={cn("flex flex-wrap items-baseline gap-y-1.5 text-sm", className)}>
      {items.map(({ label, value }, i) => (
        <div
          key={label}
          className={cn("flex items-baseline gap-1.5 pe-4", i > 0 && "border-s border-ink-200 ps-4")}
        >
          <dt className="text-ink-500">{label}</dt>
          <dd className="font-semibold tabular-nums text-ink-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
