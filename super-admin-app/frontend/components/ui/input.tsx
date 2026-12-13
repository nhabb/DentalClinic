import { cn } from "@/lib/utils"

type InputProps = React.InputHTMLAttributes<HTMLInputElement>

/* The shared field look: a plain box with a hairline border; focus draws the
 * brand border and a soft ring so the active field is obvious. */
export const fieldClass = cn(
  "h-9 w-full rounded-md border border-ink-300 bg-card px-3 text-sm text-ink-900",
  "transition-[border-color,box-shadow]",
  "placeholder:text-ink-400",
  "hover:border-ink-400",
  "focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20",
  "disabled:cursor-not-allowed disabled:opacity-55",
  "aria-invalid:border-brick-500 aria-invalid:ring-2 aria-invalid:ring-brick-500/20",
)

export function Input({ className, ...props }: InputProps) {
  return <input className={cn(fieldClass, className)} {...props} />
}
