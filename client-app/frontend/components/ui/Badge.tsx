import { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "brand" | "clay" | "honey" | "leaf" | "brick" | "neutral";

/* A quiet tinted label: pale fill, darker text, small radius, no ring.
 * Leaf, honey and brick are for status; neutral for everything else. */
const TONES: Record<BadgeTone, string> = {
  brand:   "bg-brand-50 text-brand-800",
  clay:    "bg-clay-50 text-clay-800",
  honey:   "bg-honey-50 text-honey-800",
  leaf:    "bg-leaf-50 text-leaf-800",
  brick:   "bg-brick-50 text-brick-800",
  neutral: "bg-ink-100 text-ink-700",
};

interface BadgeProps {
  icon?: ComponentType<{ className?: string }>;
  children: ReactNode;
  size?: "sm" | "md";
  /** Preferred over bgClass/textClass. */
  tone?: BadgeTone;
  /** Accepted for compatibility; the tint already says the status, so no dot is drawn. */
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
  bgClass,
  textClass,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-md text-xs font-medium",
        size === "md" ? "px-2 py-0.5" : "px-1.5 leading-5",
        tone ? TONES[tone] : cn(bgClass, textClass),
        className,
      )}
    >
      {Icon && <Icon className="text-[0.85em]" />}
      {children}
    </span>
  );
}
