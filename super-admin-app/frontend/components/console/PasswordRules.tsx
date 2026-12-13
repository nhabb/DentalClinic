import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** The rules the API enforces (backend auth/dto/password-policy.ts), shown as they are met. */
const RULES: { label: string; test: (password: string) => boolean }[] = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "An uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { label: "A lowercase letter", test: (p) => /[a-z]/.test(p) },
  { label: "A digit", test: (p) => /\d/.test(p) },
];

export const meetsPasswordRules = (password: string) => RULES.every((r) => r.test(password));

/** The checklist under a new-password field; point the field's aria-describedby at `id`. */
export function PasswordRules({ password, id }: { password: string; id: string }) {
  return (
    <ul id={id} className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
      {RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li key={rule.label} className={cn("flex items-center gap-1.5 text-xs", met ? "text-leaf-700" : "text-ink-500")}>
            <span aria-hidden className="flex size-3.5 shrink-0 items-center justify-center">
              {met ? <Check className="size-3.5" /> : <span className="size-1 rounded-full bg-ink-300" />}
            </span>
            {rule.label}
            <span className="sr-only">{met ? "(done)" : "(not yet)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
