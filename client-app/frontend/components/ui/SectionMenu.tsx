"use client";

import type { ComponentType } from "react";
import { cn } from "@/lib/utils";

/** One entry of a section menu; entries sharing a `group` sit under its heading. */
export interface MenuItem<T extends string> {
  id: T;
  label: string;
  icon: ComponentType<{ className?: string }>;
  /** A number after the name, e.g. how many invoices. Hidden at zero. */
  count?: number;
  group?: string;
}

/** An act listed under the sections ("Add appointment", "Delete patient"). */
export interface MenuAction {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  onClick: () => void;
  /** "danger" is set apart at the end of the list, in red. */
  tone?: "danger";
  disabled?: boolean;
}

/**
 * A menu of sections drawn like the Settings menu: a column beside the
 * section on a wide screen (grouped under small headings), a scrolling row
 * above it on a phone. One section shows at a time. `actions`, when given,
 * are listed under the sections under their own heading (a second row on a
 * phone), so a page's acts sit in the same tidy list as its sections.
 */
export function SectionMenu<T extends string>({
  label,
  items,
  current,
  onChange,
  actions = [],
  actionsLabel = "Actions",
}: {
  label: string;
  items: readonly MenuItem<T>[];
  current: T;
  onChange: (id: T) => void;
  actions?: readonly MenuAction[];
  actionsLabel?: string;
}) {
  const countOf = (item: MenuItem<T>) => (item.count && item.count > 0 ? item.count : null);
  const groups = items.reduce<{ name?: string; items: MenuItem<T>[] }[]>((all, item) => {
    const last = all[all.length - 1];
    if (last && last.name === item.group) last.items.push(item);
    else all.push({ name: item.group, items: [item] });
    return all;
  }, []);
  const plainActions = actions.filter((a) => a.tone !== "danger");
  const dangerActions = actions.filter((a) => a.tone === "danger");

  const actionRow = (action: MenuAction) => (
    <li key={action.id}>
      <button
        type="button"
        onClick={action.onClick}
        disabled={action.disabled}
        className={cn(
          "group flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-start text-sm transition-colors disabled:pointer-events-none disabled:opacity-50",
          action.tone === "danger"
            ? "text-brick-700 hover:bg-brick-50 hover:text-brick-800"
            : "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
        )}
      >
        <action.icon
          className={cn(
            "size-3.5 shrink-0",
            action.tone === "danger" ? "text-brick-500" : "text-ink-400 group-hover:text-ink-500",
          )}
        />
        <span className="flex-1">{action.label}</span>
      </button>
    </li>
  );

  return (
    <>
      {/* Phone: the sections in one scrolling row, the acts in a second. */}
      <div className="flex flex-col gap-2 md:hidden">
        <nav aria-label={label} className="-mx-4 overflow-x-auto px-4">
          <ul className="flex w-max gap-1 pb-1">
            {items.map((item) => {
              const active = item.id === current;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => onChange(item.id)}
                    className={cn(
                      "flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                      active ? "bg-brand-50 text-brand-700" : "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
                    )}
                  >
                    {item.label}
                    {countOf(item) !== null && <span className="text-xs tabular-nums text-ink-500">{countOf(item)}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        {actions.length > 0 && (
          <div role="group" aria-label={actionsLabel} className="-mx-4 overflow-x-auto px-4">
            <div className="flex w-max gap-2 pb-1">
              {[...plainActions, ...dangerActions].map((action) => (
                <button
                  key={action.id}
                  type="button"
                  onClick={action.onClick}
                  disabled={action.disabled}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-sm font-medium transition-colors disabled:opacity-50",
                    action.tone === "danger"
                      ? "border-brick-200 text-brick-700 hover:bg-brick-50"
                      : "border-ink-200 text-ink-700 hover:bg-ink-50",
                  )}
                >
                  <action.icon className="size-3.5 shrink-0" />
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Wide screen: grouped column, kept in view while the section scrolls. */}
      <nav aria-label={label} className="hidden w-52 shrink-0 md:block">
        <div className="sticky top-0 flex flex-col gap-5">
          {groups.map((g, gi) => (
            <div key={g.name ?? gi}>
              {g.name && <p className="mb-1 px-2.5 text-xs font-medium text-ink-500">{g.name}</p>}
              <ul className="flex flex-col gap-px">
                {g.items.map((item) => {
                  const active = item.id === current;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-current={active ? "page" : undefined}
                        onClick={() => onChange(item.id)}
                        className={cn(
                          "group flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-start text-sm transition-colors",
                          active ? "bg-brand-50 font-medium text-brand-700" : "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
                        )}
                      >
                        <item.icon
                          className={cn("size-3.5 shrink-0", active ? "text-brand-600" : "text-ink-400 group-hover:text-ink-500")}
                        />
                        <span className="flex-1">{item.label}</span>
                        {countOf(item) !== null && (
                          <span className={cn("text-xs tabular-nums", active ? "text-brand-700" : "text-ink-500")}>
                            {countOf(item)}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {actions.length > 0 && (
            <div className="border-t border-ink-100 pt-4">
              <p className="mb-1 px-2.5 text-xs font-medium text-ink-500">{actionsLabel}</p>
              <ul className="flex flex-col gap-px">{plainActions.map(actionRow)}</ul>
              {dangerActions.length > 0 && (
                <ul className="mt-2 flex flex-col gap-px border-t border-ink-100 pt-2">{dangerActions.map(actionRow)}</ul>
              )}
            </div>
          )}
        </div>
      </nav>
    </>
  );
}
