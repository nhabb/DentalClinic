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

/**
 * A menu of sections drawn like the Settings menu: a column beside the
 * section on a wide screen (grouped under small headings), a scrolling row
 * above it on a phone. One section shows at a time.
 */
export function SectionMenu<T extends string>({
  label,
  items,
  current,
  onChange,
}: {
  label: string;
  items: readonly MenuItem<T>[];
  current: T;
  onChange: (id: T) => void;
}) {
  const countOf = (item: MenuItem<T>) => (item.count && item.count > 0 ? item.count : null);
  const groups = items.reduce<{ name?: string; items: MenuItem<T>[] }[]>((all, item) => {
    const last = all[all.length - 1];
    if (last && last.name === item.group) last.items.push(item);
    else all.push({ name: item.group, items: [item] });
    return all;
  }, []);

  return (
    <>
      {/* Phone: one scrolling row. */}
      <nav aria-label={label} className="-mx-4 overflow-x-auto px-4 md:hidden">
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
        </div>
      </nav>
    </>
  );
}
