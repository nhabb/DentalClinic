import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { fieldClass } from "@/components/ui/input";

interface FormFieldProps {
  label: string;
  children: ReactNode;
  /** Shows the required marker and nothing else: validation stays on the input. */
  required?: boolean;
  /** Quiet guidance shown under the control. */
  hint?: string;
  /** When set, replaces the hint and tints it as an error. */
  error?: string;
  className?: string;
}

export function FormField({ label, children, required, hint, error, className }: FormFieldProps) {
  return (
    <div className={cn("min-w-0", className)}>
      <label className="mb-1.5 block text-[13px] font-medium text-ink-700">
        {label}
        {required && (
          <span className="ms-0.5 text-ink-400" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
      {(error || hint) && (
        <p className={cn("mt-1.5 text-xs", error ? "text-brick-600" : "text-ink-500")}>{error || hint}</p>
      )}
    </div>
  );
}

/* The canonical field look, shared with <Input>. Pages import this when
 * they render a bare <input>/<select>/<textarea> instead of the component. */
export const inputClass = fieldClass;
