"use client";

import { useMemo, type ReactNode } from "react";
import { FaChevronLeft, FaChevronRight, FaTimes } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";

/* ──────────────────────────────────────────────────────────────────────────
 * MonthCalendar — a month grid that sums amounts per day and shades each day
 * on a single-hue ramp. Click a day to select it (the page decides what the
 * selection filters). Pair it with MonthTotalsList to jump between months.
 * ────────────────────────────────────────────────────────────────────────── */

/** One dated amount; `count` lets one item stand for several (a day's sum from the API). */
export interface CalendarItem { date: string; amount: number; count?: number }

export interface MonthCalendarLabels {
  title: string;
  subtitle?: string;
  today: string;
  less: string;
  more: string;
  total: string;
  biggestDay: string;
  empty: string;
  /** e.g. (n) => `${n} expenses` */
  count: (n: number) => string;
}

interface MonthCalendarProps {
  month: Date;
  onMonthChange: (first: Date) => void;
  items: CalendarItem[];
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
  locale: string;
  labels: MonthCalendarLabels;
  /** Five steps, light -> dark (CSS colours). Defaults to the brand ramp. */
  ramp?: readonly string[];
  formatter?: (n: number) => string;
  /** Extra summary rows under the month total. */
  aside?: ReactNode;
  className?: string;
}

/* Theme scales, so the heat follows the accent and dark mode. The last two
 * steps sit in each scale's strong middle, which stays dark enough for white
 * figures in both modes. */
export const BLUE_RAMP = [
  "var(--color-brand-100)", "var(--color-brand-200)", "var(--color-brand-400)", "var(--color-brand-500)", "var(--color-brand-600)",
] as const;
export const ORANGE_RAMP = [
  "var(--color-clay-100)", "var(--color-clay-200)", "var(--color-clay-400)", "var(--color-clay-500)", "var(--color-clay-600)",
] as const;

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const firstOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1);
export const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const dayOf = (date: string) => new Date(`${date.slice(0, 10)}T12:00:00`);
const defaultMoney = (n: number) => `$${Math.round(n).toLocaleString()}`;
const compact = (n: number) => (n >= 1000 ? `$${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `$${Math.round(n)}`);

export function MonthCalendar({
  month, onMonthChange, items, selectedDate, onSelectDate, locale, labels,
  ramp = BLUE_RAMP, formatter = defaultMoney, aside, className,
}: MonthCalendarProps) {
  const { t } = useTranslation();
  const todayKey = iso(new Date());

  const cal = useMemo(() => {
    const y = month.getFullYear(), m = month.getMonth();
    const first = new Date(y, m, 1), last = new Date(y, m + 1, 0);
    const from = iso(first), to = iso(last);
    const totals: Record<string, { amount: number; count: number }> = {};
    for (const it of items) {
      const d = it.date.slice(0, 10);
      if (d < from || d > to) continue;
      const t = (totals[d] ??= { amount: 0, count: 0 });
      t.amount += it.amount; t.count += it.count ?? 1;
    }
    const lead = (first.getDay() + 6) % 7; // Monday-first
    const cells: ({ date: string; day: number; amount: number; count: number } | null)[] = Array(lead).fill(null);
    for (let d = 1; d <= last.getDate(); d++) {
      const k = iso(new Date(y, m, d));
      cells.push({ date: k, day: d, amount: totals[k]?.amount ?? 0, count: totals[k]?.count ?? 0 });
    }
    while (cells.length % 7) cells.push(null);
    const days = cells.filter((c): c is NonNullable<typeof c> => c !== null);
    const max = Math.max(0, ...days.map((c) => c.amount));
    const total = days.reduce((s, c) => s + c.amount, 0);
    const count = days.reduce((s, c) => s + c.count, 0);
    const best = days.reduce<typeof days[number] | null>((b, c) => (c.amount > (b?.amount ?? 0) ? c : b), null);
    return { cells, max, total, count, best };
  }, [items, month]);

  const heat = (amount: number) => (amount <= 0 || cal.max <= 0 ? null : ramp[Math.min(ramp.length - 1, Math.ceil((amount / cal.max) * ramp.length) - 1)]);
  const isDark = (bg: string | null) => bg !== null && ramp.indexOf(bg) >= ramp.length - 2;

  return (
    <section className={cn("rounded-lg border border-ink-200 bg-card p-5", className)}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-ink-900">{labels.title}</h3>
          {labels.subtitle && <p className="mt-0.5 text-[13px] text-ink-500">{labels.subtitle}</p>}
        </div>
        <div className="flex items-center gap-0.5 rounded-lg border border-ink-200 p-0.5">
          <button type="button" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label={t("uiMonth.previous")} className="rounded-md p-1.5 text-ink-500 transition hover:bg-ink-100 hover:text-ink-900">
            <FaChevronLeft className="text-[10px] rtl:rotate-180" />
          </button>
          <span className="min-w-[140px] px-1 text-center text-sm font-medium capitalize text-ink-900">
            {month.toLocaleDateString(locale, { month: "long", year: "numeric" })}
          </span>
          <button type="button" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label={t("uiMonth.next")} className="rounded-md p-1.5 text-ink-500 transition hover:bg-ink-100 hover:text-ink-900">
            <FaChevronRight className="text-[10px] rtl:rotate-180" />
          </button>
          <button type="button" onClick={() => onMonthChange(firstOfMonth())} className="ms-1 rounded-md px-2 py-1 text-xs font-medium text-brand-700 transition hover:bg-ink-100">
            {labels.today}
          </button>
        </div>
      </header>

      <div className="grid gap-5 md:grid-cols-[1fr_200px]">
        <div>
          <div className="mb-1 grid grid-cols-7 gap-1.5">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="text-center text-xs text-ink-500">
                {new Date(2024, 0, 8 + i).toLocaleDateString(locale, { weekday: "short" })}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {cal.cells.map((c, i) => {
              if (!c) return <div key={`e${i}`} className="aspect-square" aria-hidden />;
              const bg = heat(c.amount);
              const dark = isDark(bg);
              const selected = selectedDate === c.date;
              const isToday = c.date === todayKey;
              return (
                <button
                  key={c.date}
                  type="button"
                  onClick={() => onSelectDate(selected ? null : c.date)}
                  aria-pressed={selected}
                  title={c.count ? `${formatter(c.amount)} · ${labels.count(c.count)}` : undefined}
                  className={cn(
                    "relative flex aspect-square flex-col items-center justify-center rounded-md border text-xs transition",
                    bg ? "border-transparent hover:brightness-95" : "border-ink-100 bg-card hover:bg-ink-50",
                    dark ? "text-white" : "text-ink-700",
                    selected && "ring-2 ring-brand-600 ring-offset-1",
                    c.date > todayKey && !bg && "text-ink-300",
                  )}
                  style={bg ? { background: bg } : undefined}
                >
                  <span className={cn("leading-none", isToday && "font-semibold")}>{c.day}</span>
                  {c.amount > 0 && (
                    <span className={cn("mt-0.5 text-[10px] font-medium leading-none tabular-nums", dark ? "text-white/90" : "text-ink-900")}>{compact(c.amount)}</span>
                  )}
                  {isToday && <span className={cn("absolute bottom-1 h-1 w-1 rounded-full", dark ? "bg-white" : "bg-brand-600")} />}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-ink-500">
            <span>{labels.less}</span>
            <span className="h-2.5 w-2.5 rounded-sm border border-ink-200 bg-card" />
            {ramp.map((c) => <span key={c} className="h-2.5 w-2.5 rounded-sm" style={{ background: c }} />)}
            <span>{labels.more}</span>
          </div>
        </div>

        <div className="flex flex-col gap-4 md:border-s md:border-ink-200 md:ps-5">
          <div>
            <p className="text-[13px] text-ink-500">{labels.total}</p>
            <p className="mt-0.5 text-xl font-semibold tabular-nums text-ink-900">{formatter(cal.total)}</p>
            <p className="text-xs text-ink-500">{labels.count(cal.count)}</p>
          </div>
          {aside}
          {cal.best && cal.best.amount > 0 ? (
            <div>
              <p className="text-[13px] text-ink-500">{labels.biggestDay}</p>
              <p className="mt-0.5 text-sm font-medium text-ink-900">{dayOf(cal.best.date).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" })}</p>
              <p className="text-xs tabular-nums text-ink-500">{formatter(cal.best.amount)}</p>
            </div>
          ) : (
            <p className="text-[13px] text-ink-500">{labels.empty}</p>
          )}
          {selectedDate && (
            <button
              type="button"
              onClick={() => onSelectDate(null)}
              className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-md border border-ink-200 px-2 py-1 text-xs text-ink-700 transition hover:bg-ink-50"
            >
              {dayOf(selectedDate).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" })}
              <FaTimes aria-hidden className="text-[9px] text-ink-400" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/** Last-12-months bar list; click a month to jump the calendar there. */
export function MonthTotalsList({ items, month, onPick, locale, title, subtitle, color = "var(--color-brand-600)", formatter = defaultMoney, className }: {
  items: CalendarItem[]; month: Date; onPick: (first: Date) => void; locale: string; title: string; subtitle?: string; color?: string; formatter?: (n: number) => string; className?: string;
}) {
  const rows = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
      const key = monthKey(d);
      const value = items.filter((p) => p.date.slice(0, 7) === key).reduce((s, p) => s + p.amount, 0);
      return { key, first: d, label: d.toLocaleDateString(locale, { month: "short", year: "2-digit" }), value };
    });
  }, [items, locale]);
  const max = Math.max(0, ...rows.map((r) => r.value));
  const current = monthKey(month);
  return (
    <section className={cn("rounded-lg border border-ink-200 bg-card p-5", className)}>
      <header className="mb-4">
        <h3 className="text-[15px] font-semibold text-ink-900">{title}</h3>
        {subtitle && <p className="mt-0.5 text-[13px] text-ink-500">{subtitle}</p>}
      </header>
      <ul className="space-y-2">
        {rows.map((r) => {
          const active = r.key === current;
          return (
            <li key={r.key}>
              <button type="button" onClick={() => onPick(r.first)} aria-pressed={active} className={cn("w-full rounded-md px-1 py-0.5 text-start transition hover:bg-ink-50", active && "bg-ink-50")}>
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className={cn("text-ink-700 capitalize", active && "font-medium text-ink-900")}>{r.label}</span>
                  <span className="tabular-nums font-medium text-ink-900">{formatter(r.value)}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-100">
                  <div className="h-full rounded-full transition-all" style={{ width: `${max > 0 ? (r.value / max) * 100 : 0}%`, background: color, opacity: active ? 1 : 0.55 }} />
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
