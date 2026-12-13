"use client";

/**
 * Shared chart pieces for the dashboard and the analytics pages
 * (app/admin/<area>/analytics): a plain section, a figure, a breakdown list,
 * horizontal bars and the chart tooltip, plus the chart colours.
 *
 * Every colour reads a theme scale (`--p-<scale>-<n>`, see app/globals.css),
 * never a literal hex, so charts follow dark mode and the chosen accent.
 * Recharts takes these `var(...)` strings for fill and stroke as they are.
 */

import { type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";

const scale = (name: "brand" | "ink" | "clay" | "honey" | "leaf" | "brick", n: number) => `var(--p-${name}-${n})`;

/* ──────────────────────────────────────────────────────────────────────────
 * Colours: categorical slots in a fixed order (never cycled by meaning),
 * status colours, and the neutrals a chart is drawn with.
 * ────────────────────────────────────────────────────────────────────────── */
export const SERIES = [
  scale("brand", 500),
  scale("clay", 400),
  scale("leaf", 500),
  scale("honey", 400),
  scale("ink", 400),
  scale("brand", 300),
  scale("clay", 600),
  scale("brick", 400),
] as const;
export const STATUS = {
  good: scale("leaf", 500),
  warning: scale("honey", 400),
  serious: scale("clay", 500),
  critical: scale("brick", 500),
} as const;
export const INK = {
  primary: scale("ink", 900),
  secondary: scale("ink", 600),
  muted: scale("ink", 500),
  grid: scale("ink", 100),
  /** The card colour behind a chart: white by day, the dark surface at night. */
  surface: "var(--color-white, #fff)",
} as const;
/** Money in is the one coloured series; money out stays neutral beside it. */
export const INCOME = scale("brand", 500);
export const EXPENSE = scale("ink", 300);
export const NET = INK.secondary;
/** The colour of anything outside the named slots ("Other"). */
export const OTHER = scale("ink", 300);

export const APPT_STATUS_COLOR: Record<string, string> = {
  scheduled: scale("honey", 400),
  confirmed: scale("brand", 500),
  in_progress: scale("brand", 300),
  completed: STATUS.good,
  cancelled: scale("ink", 300),
  no_show: STATUS.critical,
};
export const INVOICE_STATUS_COLOR: Record<string, string> = { open: scale("brand", 500), partial: STATUS.warning, paid: STATUS.good };
export const STOCK_COLOR: Record<string, string> = { ok: STATUS.good, low: STATUS.warning, out: STATUS.critical };

/** Whole dollars, with the sign in front: "$1,240", "−$300". */
export const money = (n: number) => `${n < 0 ? "−" : ""}$${Math.round(Math.abs(n)).toLocaleString()}`;

/* ──────────────────────────────────────────────────────────────────────────
 * Layout atoms
 * ────────────────────────────────────────────────────────────────────────── */

/** A titled block with a hairline border; the one container a chart sits in. */
export function Card({ title, subtitle, action, children, className }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 rounded-lg border border-ink-200 bg-white p-4 sm:p-5", className)}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3 className="font-sans text-sm font-semibold tracking-normal text-ink-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[13px] text-ink-500">{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function ChartTooltip({ active, payload, label, formatter }: { active?: boolean; payload?: any[]; label?: string; formatter?: (v: number) => string }) {
  if (!active || !payload || payload.length === 0) return null;
  const fmt = formatter ?? ((v: number) => v.toLocaleString());
  // A row may carry a longer name for its bar than the axis has room for ("7 Dec – 13 Dec").
  const title = payload[0]?.payload?.fullLabel ?? label;
  return (
    <div className="rounded-md border border-ink-200 bg-white px-3 py-2 text-xs shadow-md">
      {title && <p className="mb-1 font-medium text-ink-900">{title}</p>}
      {payload.map((p) => (
        <p key={p.dataKey ?? p.name} className="flex items-center gap-2 text-ink-700">
          <span className="inline-block h-2 w-2 rounded-sm" style={{ background: p.color || p.payload?.fill || p.fill }} />
          <span className="text-ink-500">{p.name}</span>
          <span className="ms-auto ps-3 font-medium tabular-nums text-ink-900">{fmt(Number(p.value))}</span>
        </p>
      ))}
    </div>
  );
}

export interface Slice { key: string; label: string; value: number; color: string; count?: number }

const EmptyLine = ({ children }: { children: ReactNode }) => (
  <p className="py-8 text-center text-sm text-ink-500">{children}</p>
);

/**
 * A breakdown: one bar split in proportion, then each part with its value and
 * share. Click a row to filter. (It replaced a doughnut with the total in the
 * middle; the name stays so the analytics pages need no change. `hint` was
 * the doughnut's centre label and is no longer drawn.)
 */
export function Donut({ slices, selected, onSelect, formatter, emptyLabel }: {
  slices: Slice[]; selected: string | null; onSelect: (key: string) => void; formatter?: (v: number) => string; emptyLabel: string; hint?: string;
}) {
  const { t } = useTranslation();
  const total = slices.reduce((s, x) => s + x.value, 0);
  const fmt = formatter ?? ((v: number) => v.toLocaleString());
  if (total <= 0) return <EmptyLine>{emptyLabel}</EmptyLine>;
  return (
    <div>
      <div className="flex h-2 w-full overflow-hidden rounded-sm bg-ink-100" aria-hidden>
        {slices.map((s) => (
          <span
            key={s.key}
            className={cn("h-full", selected && selected !== s.key && "opacity-30")}
            style={{ width: `${(s.value / total) * 100}%`, background: s.color }}
          />
        ))}
      </div>
      <ul className="mt-3">
        {slices.map((s) => {
          const active = selected === s.key;
          return (
            <li key={s.key}>
              <button
                type="button"
                onClick={() => onSelect(s.key)}
                aria-pressed={active}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-start text-[13px] hover:bg-ink-50",
                  active && "bg-ink-50",
                  selected && !active && "text-ink-400",
                )}
              >
                <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: s.color }} />
                <span className={cn("min-w-0 flex-1 truncate", active ? "font-medium text-ink-900" : "text-ink-700")}>{s.label}</span>
                <span className="tabular-nums text-ink-900">{fmt(s.value)}</span>
                <span className="w-10 text-end tabular-nums text-ink-500">{Math.round((s.value / total) * 100)}%</span>
              </button>
            </li>
          );
        })}
        <li className="mt-1 flex items-center gap-2 border-t border-ink-100 px-1.5 pt-2 text-[13px]">
          <span className="flex-1 text-ink-500">{t("adminDashboard.home.total")}</span>
          <span className="font-medium tabular-nums text-ink-900">{fmt(total)}</span>
          <span className="w-10" />
        </li>
      </ul>
    </div>
  );
}

/** Horizontal bars, longest first as given; click a row to filter. */
export function HBars({ rows, selected, onSelect, emptyLabel, formatter }: {
  rows: Slice[]; selected: string | null; onSelect: (key: string) => void; emptyLabel: string; formatter?: (v: number) => string;
}) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  const fmt = formatter ?? ((v: number) => v.toLocaleString());
  if (max <= 0) return <EmptyLine>{emptyLabel}</EmptyLine>;
  return (
    <ul className="space-y-1">
      {rows.map((r) => {
        const active = selected === r.key;
        return (
          <li key={r.key}>
            <button
              type="button"
              onClick={() => onSelect(r.key)}
              aria-pressed={active}
              className={cn("w-full rounded-md px-1.5 py-1.5 text-start hover:bg-ink-50", active && "bg-ink-50", selected && !active && "opacity-50")}
            >
              <span className="mb-1 flex items-center justify-between gap-2 text-[13px]">
                <span className={cn("truncate", active ? "font-medium text-ink-900" : "text-ink-700")}>{r.label}</span>
                <span className="tabular-nums text-ink-900">{fmt(r.value)}</span>
              </span>
              <span className="block h-1.5 w-full overflow-hidden rounded-sm bg-ink-100">
                <span className="block h-full rounded-sm" style={{ width: `${(r.value / max) * 100}%`, background: r.color }} />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** "+12% vs previous period", or nothing when there is no earlier figure to compare with. */
export function ComparedLine({ delta }: { delta?: number | null }) {
  const { t } = useTranslation();
  if (delta === undefined || delta === null || !Number.isFinite(delta)) return null;
  const rounded = Math.round(delta);
  // Isolated so the sign stays in front of the number in Arabic.
  const figure = `⁦${rounded > 0 ? "+" : rounded < 0 ? "−" : ""}${Math.abs(rounded)}%⁩`;
  return (
    <p className="mt-0.5 text-xs text-ink-500">
      {rounded === 0 ? t("adminDashboard.home.sameAsPrevious") : t("adminDashboard.home.vsPrevious").replace("{pct}", figure)}
    </p>
  );
}

/**
 * One figure: a muted label, the number, and an optional quiet line under it.
 * A hairline above each figure separates them in any grid, without a box.
 * `icon` is accepted for older callers and not drawn.
 */
export function Kpi({ label, value, sub, delta, tone = "neutral" }: {
  icon?: ReactNode; label: string; value: string; sub?: string; delta?: number | null; tone?: "neutral" | "good" | "bad" | "warn";
}) {
  const valueClass = tone === "bad" ? "text-brick-700" : tone === "warn" ? "text-honey-800" : "text-ink-900";
  return (
    <div className="min-w-0 border-t border-ink-200 pt-3">
      <p className="truncate text-[13px] text-ink-500">{label}</p>
      <p className={cn("mt-1 truncate text-2xl font-semibold tabular-nums tracking-tight", valueClass)} title={value}>
        {value}
      </p>
      {sub && <p className="mt-0.5 text-xs text-ink-500">{sub}</p>}
      <ComparedLine delta={delta} />
    </div>
  );
}
