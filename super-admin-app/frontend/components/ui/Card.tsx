import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A bordered panel. Used where a box helps the eye: around a table, a list
 * of rows. Plain content (forms, details, charts) sits on the page under a
 * Section heading instead.
 */
export function Card({
  className,
  children,
  interactive,
}: {
  className?: string;
  children: ReactNode;
  /** Only for cards that are themselves clickable. */
  interactive?: boolean;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-ink-200 bg-card",
        interactive && "cursor-pointer transition-colors hover:border-ink-300 hover:bg-ink-50",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Accepted for older call sites; no longer drawn. */
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-ink-200 px-4 py-3",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-ink-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-ink-500">{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("p-4", className)}>{children}</div>;
}
