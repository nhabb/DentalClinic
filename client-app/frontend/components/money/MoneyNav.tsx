"use client";

import type { ComponentType } from "react";
import { FaCashRegister, FaClipboardList, FaFileInvoiceDollar, FaHistory } from "react-icons/fa";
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
 * section on a wide screen (grouped under small headings), a scrolling row of
 * chips above it on a phone. One section shows at a time.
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
        <ul className="flex w-max gap-2 pb-1">
          {items.map((item) => {
            const active = item.id === current;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => onChange(item.id)}
                  className={cn(
                    "flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                    active ? "border-brand-200 bg-brand-50 text-brand-700" : "border-ink-200 bg-white text-ink-600 hover:bg-ink-50",
                  )}
                >
                  <item.icon className="size-3.5 shrink-0" />
                  {item.label}
                  {countOf(item) !== null && <span className="text-xs tabular-nums opacity-70">{countOf(item)}</span>}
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
              {g.name && (
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-400">{g.name}</p>
              )}
              <ul className="flex flex-col gap-0.5">
                {g.items.map((item) => {
                  const active = item.id === current;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-current={active ? "page" : undefined}
                        onClick={() => onChange(item.id)}
                        className={cn(
                          "group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start text-sm font-medium transition-colors",
                          active ? "bg-brand-50 text-brand-700" : "text-ink-600 hover:bg-ink-50 hover:text-ink-900",
                        )}
                      >
                        <item.icon
                          className={cn("size-4 shrink-0", active ? "text-brand-600" : "text-ink-400 group-hover:text-ink-500")}
                        />
                        <span className="flex-1">{item.label}</span>
                        {countOf(item) !== null && (
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                              active ? "bg-brand-100 text-brand-700" : "bg-ink-100 text-ink-500",
                            )}
                          >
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

/** The stages of one patient's money file, one shown at a time. */
export type MoneySection = "quote" | "invoices" | "payments" | "history";

export const MONEY_SECTIONS: readonly MoneySection[] = ["quote", "invoices", "payments", "history"];

/** The money file's menu: Quote, Invoices, Payments, History. */
export function MoneyNav({
  current,
  counts,
  onChange,
}: {
  current: MoneySection;
  counts?: Partial<Record<MoneySection, number>>;
  onChange: (section: MoneySection) => void;
}) {
  const items: MenuItem<MoneySection>[] = [
    { id: "quote", label: "Quote", icon: FaClipboardList },
    { id: "invoices", label: "Invoices", icon: FaFileInvoiceDollar, count: counts?.invoices },
    { id: "payments", label: "Payments", icon: FaCashRegister, count: counts?.payments },
    { id: "history", label: "History", icon: FaHistory },
  ];
  return <SectionMenu label="Money file" items={items} current={current} onChange={onChange} />;
}
