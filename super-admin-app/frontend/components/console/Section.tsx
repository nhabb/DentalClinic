import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A part of a page: a heading, an optional line under it and its actions.
 * Content that sits straight on the page (a form, details, a chart) gets a
 * hairline under the heading; a table brings its own border, so pass
 * `divider={false}` and the Card's edge does that job.
 */
export function Section({
  title,
  description,
  action,
  divider = true,
  children,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  divider?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0", className)}>
      <div
        className={cn(
          "flex flex-wrap items-end justify-between gap-x-4 gap-y-2",
          divider && "border-b border-ink-200 pb-2.5",
        )}
      >
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink-900">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] text-ink-500">{description}</p>}
        </div>
        {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
      </div>
      {children !== undefined && <div className={divider ? "mt-4" : "mt-3"}>{children}</div>}
    </section>
  );
}
