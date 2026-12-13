import { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Semantic tones. Still accepted; a figure is drawn in neutrals whatever the tone. */
export type StatTone = "brand" | "clay" | "honey" | "leaf" | "brick" | "neutral";

interface StatsCardProps {
  /** Accepted for compatibility. A figure is a label and a number; it shows no icon. */
  icon?: ComponentType<{ className?: string }>;
  value: ReactNode;
  label: string;
  /** Accepted for compatibility; colour is kept for status, not for figures. */
  tone?: StatTone;
  /** Short qualifier under the value, e.g. "vs. last month". */
  hint?: string;
  onClick?: () => void;
  /** Legacy colour hooks, accepted and ignored. */
  iconBgClass?: string;
  iconColorClass?: string;
  accentClass?: string;
  /** Layout classes for this figure. */
  className?: string;
}

/**
 * One figure of a strip: a muted label over a tabular number, with a hairline
 * on its leading edge. A grid of them reads as one plain row of figures, and
 * still lines up when the grid wraps to two per row on a phone, because every
 * figure carries its own divider.
 */
export function StatsCard({ value, label, hint, onClick, className }: StatsCardProps) {
  const body = (
    <>
      <span className="block text-[13px] leading-snug text-ink-500">{label}</span>
      <span
        className={cn(
          "mt-1 block truncate text-xl font-semibold leading-tight tabular-nums text-ink-900 sm:text-2xl",
          onClick && "transition-colors group-hover:text-brand-700",
        )}
      >
        {value}
      </span>
      {hint && <span className="mt-0.5 block text-xs text-ink-500">{hint}</span>}
    </>
  );

  const frame = cn("block w-full min-w-0 border-s border-ink-200 ps-3 text-start sm:ps-4", className);

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn("group cursor-pointer", frame)}>
        {body}
      </button>
    );
  }
  return <div className={frame}>{body}</div>;
}

/**
 * Figures side by side: two to a row on a phone, all in one row from a
 * tablet up. Put StatsCards inside; each brings its own divider.
 */
export function FigureStrip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-4 gap-y-5 md:auto-cols-fr md:grid-flow-col md:grid-cols-none", className)}>
      {children}
    </div>
  );
}
