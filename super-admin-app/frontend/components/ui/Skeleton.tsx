import { cn } from "@/lib/utils";

/** Placeholder bar. Prefer it over a spinner where the shape of the incoming
 *  content is already known: the page stops jumping on load. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton h-4 w-full", className)} />;
}

/** Placeholder rows sized for the console's list tables. */
export function SkeletonRows({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={cn("divide-y divide-ink-100", className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-6 px-4 py-3.5">
          <Skeleton className="h-3 max-w-[30%] flex-1" />
          <Skeleton className="hidden h-3 max-w-[18%] flex-1 sm:block" />
          <Skeleton className="ms-auto h-3 w-16 shrink-0" />
        </div>
      ))}
    </div>
  );
}
