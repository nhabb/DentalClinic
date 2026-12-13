import { cn } from "@/lib/utils"

type InputProps = React.InputHTMLAttributes<HTMLInputElement>

/* The shared field look: a plain white field with a hairline border; the
 * focused field takes the brand border and a thin ring. */
export const fieldClass = cn(
  "h-11 w-full rounded-lg border border-ink-200 bg-card px-3.5 text-sm text-ink-900",
  "transition-[border-color,box-shadow] duration-150",
  "placeholder:text-ink-400",
  "hover:border-ink-300",
  "focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15",
  "disabled:cursor-not-allowed disabled:opacity-55",
  "aria-invalid:border-brick-400 aria-invalid:ring-2 aria-invalid:ring-brick-500/15",
)

export function Input({ className, ...props }: InputProps) {
  return <input className={cn(fieldClass, className)} {...props} />
}
