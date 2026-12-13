import { cn } from "@/lib/utils";

/** Full-area loading state. `label` is announced to screen readers. */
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
      className={cn("flex h-64 flex-col items-center justify-center gap-3", className)}
    >
      <span aria-hidden className="relative flex size-6 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-2 border-ink-200" />
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-ink-600" />
      </span>
      <span className="text-[13px] text-ink-500">{label}</span>
    </div>
  );
}
