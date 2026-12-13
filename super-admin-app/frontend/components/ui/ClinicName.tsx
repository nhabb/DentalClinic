/**
 * The clinic's name as a wordmark, with an optional line beneath it (branch,
 * "Admin Panel", "Operator console"). One component so the name looks the
 * same in every header: the app's sans, semibold, up to two lines, never
 * truncated to a single clipped word.
 *
 * Copy in client-app/frontend/components/ui/ClinicName.tsx (that one may
 * still use the display serif).
 */
const SIZES = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
} as const;

export interface ClinicNameProps {
  /** Clinic name; null while loading renders an empty line of the same height. */
  name?: string | null;
  /** Second line: the branch, or the app area when there is no branch. */
  detail?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}

export function ClinicName({ name, detail, size = "md", className = "" }: ClinicNameProps) {
  return (
    <span className={`flex min-w-0 flex-col leading-tight ${className}`.trim()}>
      <span className={`line-clamp-2 font-semibold text-ink-900 ${SIZES[size]}`} title={name ?? undefined}>
        {name ?? " "}
      </span>
      {detail && (
        <span className="truncate text-xs text-ink-500" title={detail}>
          {detail}
        </span>
      )}
    </span>
  );
}
