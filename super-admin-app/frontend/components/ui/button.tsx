import { forwardRef } from "react"
import { cn } from "@/lib/utils"

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
}

/* Every variant keeps the same geometry so swapping one for another never
 * shifts the layout: only colour changes. No shadows; brand is for the one
 * primary action of a view. */
const variants = {
  /* Primary action. One per view. */
  default:
    "bg-primary text-primary-foreground hover:bg-brand-700",
  /* Kept for older call sites; reads like a primary button in clay. */
  accent:
    "bg-clay-600 text-white hover:bg-clay-700",
  outline:
    "border border-ink-300 bg-card text-ink-800 hover:bg-ink-50 hover:text-ink-900",
  /* A neutral tint: interactive without competing with the primary. */
  soft:
    "bg-ink-100 text-ink-800 hover:bg-ink-200",
  secondary:
    "bg-ink-100 text-ink-800 hover:bg-ink-200",
  ghost:
    "text-ink-700 hover:bg-ink-100 hover:text-ink-900",
  destructive:
    "bg-destructive text-destructive-foreground hover:bg-brick-700",
  link:
    "text-brand-700 underline-offset-4 hover:underline hover:text-brand-800",
}

const sizes = {
  default: "h-9 px-3.5 text-sm gap-2",
  sm: "h-8 px-2.5 text-[13px] gap-1.5",
  lg: "h-10 px-4 text-sm gap-2",
  xl: "h-11 px-5 text-[15px] gap-2",
  icon: "h-9 w-9",
  "icon-sm": "h-8 w-8",
}

export function buttonVariants({
  variant = "default",
  size = "default",
}: { variant?: keyof typeof variants; size?: keyof typeof sizes } = {}) {
  return cn(
    "inline-flex shrink-0 items-center justify-center rounded-md font-medium whitespace-nowrap transition-colors",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400",
    "disabled:pointer-events-none disabled:opacity-45",
    "[&>svg]:shrink-0 [&>svg]:size-3.5",
    variants[variant],
    sizes[size],
  )
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    )
  }
)

Button.displayName = "Button"
