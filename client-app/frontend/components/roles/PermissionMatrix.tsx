"use client";

import { useEffect, useMemo, useState } from "react";
import { FaLock } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Permission, PermissionGroup, Role } from "@/lib/api/roles";
import { usePermissions } from "@/lib/permissions";
import { planIncludes } from "@/lib/plan";

type Props = {
  role: Role;
  catalog: PermissionGroup[];
  /** Whether the viewer holds `roles:edit`; otherwise the matrix is read-only. */
  canEdit: boolean;
  /** Whether the viewer holds `roles:delete`; a custom role nobody holds can then be removed. */
  canDelete: boolean;
  saving: boolean;
  onSave: (permissions: string[]) => Promise<void>;
  onEditDetails: () => void;
  onDelete: () => void;
};

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((key) => b.includes(key));

/**
 * The permissions of one role, grouped by area, as a checkbox grid. Changes are
 * held locally until "Save" so an admin can review the whole set before it
 * takes effect for everyone holding the role.
 */
export function PermissionMatrix({
  role,
  catalog,
  canEdit,
  canDelete,
  saving,
  onSave,
  onEditDetails,
  onDelete,
}: Props) {
  const { t } = useTranslation();
  const { user } = usePermissions();
  // What the clinic's plan leaves out is shown, locked, and never selected.
  const inPlan = (p: Permission) => !p.feature || planIncludes(user?.access, p.feature);
  const [selected, setSelected] = useState<string[]>(role.permissions);

  // Switching roles (or a save landing) resets the draft to what the server holds.
  useEffect(() => setSelected(role.permissions), [role.key, role.permissions]);

  const editable = canEdit && !role.locked;
  const dirty = useMemo(() => !sameSet(selected, role.permissions), [selected, role.permissions]);
  const deletable = canDelete && !role.is_system && role.users_count === 0;

  const toggle = (key: string) =>
    setSelected((current) =>
      current.includes(key) ? current.filter((k) => k !== key) : [...current, key],
    );

  const setGroup = (group: PermissionGroup, on: boolean) => {
    const keys = group.permissions.filter(inPlan).map((p) => p.key);
    setSelected((current) =>
      on ? Array.from(new Set([...current, ...keys])) : current.filter((k) => !keys.includes(k)),
    );
  };

  return (
    <section aria-labelledby="role-heading" className="flex h-full flex-col">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-200 px-5 py-4">
        <div className="min-w-0">
          <h2 id="role-heading" className="text-base font-semibold text-ink-900">
            {role.name}
          </h2>
          <p className="mt-0.5 text-sm text-ink-500">{role.description || t("roles.noDescription")}</p>
          {role.locked && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-500">
              <FaLock className="shrink-0 text-[10px]" aria-hidden /> {t("roles.lockedHint")}
            </p>
          )}
        </div>
        {(canEdit || deletable) && (
          <div className="flex shrink-0 gap-2">
            {canEdit && !role.is_system && (
              <Button variant="outline" size="sm" onClick={onEditDetails}>
                {t("roles.editDetails")}
              </Button>
            )}
            {deletable && (
              <Button variant="ghost" size="sm" className="text-brick-700" onClick={onDelete}>
                {t("common.delete")}
              </Button>
            )}
          </div>
        )}
      </header>

      <div className="flex-1 divide-y divide-ink-100 overflow-auto px-5">
        {catalog.map((group) => {
          const keys = group.permissions.filter(inPlan).map((p) => p.key);
          const checked = keys.filter((k) => selected.includes(k)).length;
          return (
            <fieldset key={group.key} disabled={!editable} className="min-w-0 py-4">
              <legend className="flex w-full items-center justify-between gap-3 pb-2">
                <span className="text-sm font-semibold text-ink-900">{group.label}</span>
                {editable && keys.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setGroup(group, checked < keys.length)}
                    className="text-xs font-medium text-brand-700 hover:underline"
                  >
                    {checked < keys.length ? t("roles.selectAll") : t("roles.clearAll")}
                  </button>
                )}
              </legend>
              <div className="grid gap-x-6 sm:grid-cols-2">
                {group.permissions.map((permission) => {
                  if (!inPlan(permission)) {
                    return (
                      <div
                        key={permission.key}
                        title={permission.key}
                        className="-mx-2 flex items-start gap-3 rounded-md px-2 py-1.5 text-sm text-ink-400"
                      >
                        <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={false} disabled readOnly />
                        <span className="min-w-0">
                          {permission.label}
                          <span className="ms-2 inline-flex items-center gap-1 text-xs">
                            <FaLock aria-hidden className="text-[9px]" /> {t("plan.notInPlan")}
                          </span>
                        </span>
                      </div>
                    );
                  }
                  const on = selected.includes(permission.key);
                  return (
                    // The API's code name (appointments:read) stays out of sight, as a tooltip for whoever needs it.
                    <label
                      key={permission.key}
                      title={permission.key}
                      className={cn(
                        "-mx-2 flex items-start gap-3 rounded-md px-2 py-1.5 text-sm",
                        editable ? "cursor-pointer hover:bg-ink-50" : "cursor-default",
                      )}
                    >
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 shrink-0 accent-brand-600"
                        checked={on}
                        onChange={() => toggle(permission.key)}
                      />
                      <span className={cn("min-w-0", on ? "text-ink-900" : "text-ink-600")}>{permission.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>

      {editable && (
        <footer className="flex items-center justify-between gap-3 border-t border-ink-200 px-5 py-3">
          <span className="text-xs text-ink-500">
            {dirty ? t("roles.unsavedChanges") : t("roles.allSaved")}
          </span>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={!dirty || saving}
              onClick={() => setSelected(role.permissions)}
            >
              {t("roles.discard")}
            </Button>
            <Button size="sm" disabled={!dirty || saving} onClick={() => onSave(selected)}>
              {saving ? t("common.loading") : t("common.save")}
            </Button>
          </div>
        </footer>
      )}
    </section>
  );
}
