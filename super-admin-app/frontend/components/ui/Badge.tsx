import { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "brand" | "clay" | "honey" | "leaf" | "brick" | "neutral";

/* A quiet tint, no ring. Colour is for status (leaf, honey, brick); anything
 * that is only a label should be neutral. */
const TONES: Record<BadgeTone, string> = {
  brand:   "bg-brand-50 text-brand-800",
  clay:    "bg-clay-50 text-clay-800",
  honey:   "bg-honey-100 text-honey-800",
  leaf:    "bg-leaf-100 text-leaf-800",
  brick:   "bg-brick-100 text-brick-800",
  neutral: "bg-ink-100 text-ink-700",
};

interface BadgeProps {
  icon?: ComponentType<{ className?: string }>;
  children: ReactNode;
  size?: "sm" | "md";
  /** Preferred over bgClass/textClass. */
  tone?: BadgeTone;
  /** Small leading dot, for a status. */
  dot?: boolean;
  /** Legacy escape hatches. */
  bgClass?: string;
  textClass?: string;
  className?: string;
}

export function Badge({
  icon: Icon,
  children,
  size = "sm",
  tone,
  dot,
  bgClass,
  textClass,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md font-medium",
        size === "md" ? "px-2 py-0.5 text-[13px]" : "px-1.5 py-px text-xs",
        tone ? TONES[tone] : cn(bgClass, textClass),
        className,
      )}
    >
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {Icon && <Icon className="text-[0.85em]" />}
      {children}
    </span>
  );
}
