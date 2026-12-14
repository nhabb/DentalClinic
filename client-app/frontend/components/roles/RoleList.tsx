"use client";

import { FaLock } from "react-icons/fa";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/api/roles";

type Props = {
  roles: Role[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
};

/** The clinic's roles as a selectable list; the matrix beside it edits the selected one. */
export function RoleList({ roles, selectedKey, onSelect }: Props) {
  const { t, language } = useTranslation();

  /**
   * "1 user", "3 users": the plural form the language asks for (Arabic has
   * six), falling back to `other` when a language does not spell one out.
   */
  const counted = (base: "userCount" | "permissionCount", n: number) => {
    const exact = `roles.${base}.${new Intl.PluralRules(language).select(n)}`;
    const text = t(exact);
    return (text === exact ? t(`roles.${base}.other`) : text).replace("{n}", String(n));
  };

  return (
    <ul className="space-y-0.5" aria-label={t("roles.tabRoles")}>
      {roles.map((role) => {
        const selected = role.key === selectedKey;
        return (
          <li key={role.key}>
            <button
              type="button"
              onClick={() => onSelect(role.key)}
              aria-current={selected ? "true" : undefined}
              className={cn(
                "flex w-full flex-col rounded-md px-3 py-2.5 text-start transition-colors",
                selected ? "bg-brand-50" : "hover:bg-ink-50",
              )}
            >
              <span className="flex items-center gap-2">
                <span className={cn("truncate text-sm font-medium", selected ? "text-brand-800" : "text-ink-900")}>{role.name}</span>
                {role.locked && <FaLock className="shrink-0 text-[10px] text-ink-400" aria-label={t("roles.lockedHint")} />}
                {role.is_system && <span className="ms-auto shrink-0 text-xs text-ink-500">{t("roles.system")}</span>}
              </span>
              <span className="mt-0.5 text-xs tabular-nums text-ink-500">
                {counted("userCount", role.users_count)} · {counted("permissionCount", role.permissions.length)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
