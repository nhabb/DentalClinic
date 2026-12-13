import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A bordered panel, for content that is one object (a form, a connection).
 * Most sections need no card: a heading, spacing and a hairline do the job.
 */
export function Card({
  className,
  children,
  interactive,
}: {
  className?: string;
  children: ReactNode;
  /** For cards that are themselves clickable: the border answers the pointer. */
  interactive?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-ink-200 bg-card",
        interactive && "cursor-pointer transition-colors hover:border-ink-300",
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
  /** Accepted for compatibility; a card title needs no icon beside it. */
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 px-5 py-3.5",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="truncate text-[15px] font-semibold text-ink-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-ink-500">{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("p-5", className)}>{children}</div>;
}
