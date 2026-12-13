/**
 * The clinic's name as a wordmark, with an optional line beneath it (the
 * branch). One component so the name looks the same in every header of the
 * clinic app: the body sans, semibold, up to two lines, never truncated to a
 * single clipped word.
 *
 * A copy lives in super-admin-app/frontend/components/ui/ClinicName.tsx.
 */
const SIZES = {
  sm: "text-sm",
  md: "text-[15px]",
  lg: "text-base",
} as const;

export interface ClinicNameProps {
  /** Clinic name; null while loading renders an empty line of the same height. */
  name?: string | null;
  /** Second line, e.g. the branch. Nothing is shown when it is empty. */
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
