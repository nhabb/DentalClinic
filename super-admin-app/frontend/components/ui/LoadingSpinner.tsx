import { cn } from "@/lib/utils";

/** Full-area loading state. `label` is announced to screen readers and shown beside the spinner. */
export function LoadingSpinner({
  label = "Loading",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("flex h-40 items-center justify-center gap-2.5 text-[13px] text-ink-500", className)}
    >
      <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-ink-200 border-t-ink-500" />
      {label}
    </div>
  );
}
