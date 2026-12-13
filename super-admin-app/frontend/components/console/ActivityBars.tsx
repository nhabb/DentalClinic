import { formatMonth, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Series {
  label: string;
  /** Optional bar colour for every month; by default past months are grey and the current one brand. */
  barClass?: string;
  values: number[];
  format?: (n: number) => string;
}

interface Props {
  /** "YYYY-MM", oldest first; the last one is the current month. */
  months: string[];
  series: Series[];
}

/** "Dec" from "2026-12". */
function shortMonth(yyyyMm: string): string {
  const [y, m] = yyyyMm.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short" });
}

/**
 * Six months of activity as small multiples: one small bar chart per measure,
 * each on its own scale, side by side. Measures of different units never share
 * an axis. Plain CSS, no chart library; hover a bar for its value.
 */
export function ActivityBars({ months, series }: Props) {
  const columns = series.length >= 3 ? "sm:grid-cols-3" : series.length === 2 ? "sm:grid-cols-2" : "";
  return (
    <div className={cn("grid grid-cols-1 gap-x-8 gap-y-6", columns)}>
      {series.map((s) => (
        <MonthBars key={s.label} months={months} series={s} />
      ))}
    </div>
  );
}

function MonthBars({ months, series }: { months: string[]; series: Series }) {
  const show = series.format ?? formatNumber;
  const max = Math.max(1, ...series.values);
  const current = series.values[months.length - 1] ?? 0;

  return (
    <figure className="min-w-0">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="truncate text-[13px] text-ink-500">{series.label}</span>
        <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-900">
          {show(current)} <span className="font-normal text-ink-500">this month</span>
        </span>
      </figcaption>

      <div aria-hidden className="mt-3 flex h-24 items-end gap-1.5 border-b border-ink-200">
        {months.map((month, i) => {
          const value = series.values[i] ?? 0;
          const height = Math.round((value / max) * 100);
          const isCurrent = i === months.length - 1;
          return (
            <div key={month} className="flex h-full flex-1 items-end justify-center" title={`${formatMonth(month)}: ${show(value)}`}>
              <div
                className={cn(
                  "w-full max-w-7 rounded-t-sm",
                  series.barClass ?? (isCurrent ? "bg-brand-500" : "bg-ink-300"),
                )}
                style={{ height: `${Math.max(height, value > 0 ? 3 : 0)}%` }}
              />
            </div>
          );
        })}
      </div>
      <div aria-hidden className="mt-1.5 flex gap-1.5">
        {months.map((month) => (
          <span key={month} className="flex-1 text-center text-[11px] text-ink-400">
            {shortMonth(month)}
          </span>
        ))}
      </div>

      {/* The same figures for screen readers. */}
      <table className="sr-only">
        <caption>{series.label} per month</caption>
        <tbody>
          {months.map((month, i) => (
            <tr key={month}>
              <th scope="row">{formatMonth(month)}</th>
              <td>{show(series.values[i] ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
