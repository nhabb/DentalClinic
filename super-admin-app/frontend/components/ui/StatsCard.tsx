import { ComponentType } from "react";
import { cn } from "@/lib/utils";

/** Kept for older call sites; a figure only takes colour when it is a status. */
export type StatTone = "brand" | "clay" | "honey" | "leaf" | "brick" | "neutral";

interface StatsCardProps {
  /** Accepted for older call sites; no longer drawn. */
  icon?: ComponentType<{ className?: string }>;
  value: React.ReactNode;
  label: string;
  tone?: StatTone;
  /** Short qualifier under the value, e.g. "12 total". */
  hint?: string;
  onClick?: () => void;
  /** Legacy escape hatches, ignored. */
  iconBgClass?: string;
  iconColorClass?: string;
  accentClass?: string;
}

/**
 * A single figure in a bordered box: muted label, the number, an optional
 * line under it. For a row of figures use StatStrip, which shares the
 * dividers instead of drawing a box per figure.
 */
export function StatsCard({ value, label, hint, onClick }: StatsCardProps) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      {...(onClick ? { type: "button" as const, onClick } : {})}
      className={cn(
        "w-full rounded-lg border border-ink-200 bg-card px-4 py-3 text-start",
        onClick && "cursor-pointer transition-colors hover:bg-ink-50",
      )}
    >
      <p className="text-[13px] text-ink-500">{label}</p>
      <p className="mt-1 truncate text-2xl font-semibold tabular-nums text-ink-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-ink-500">{hint}</p>}
    </Tag>
  );
}
