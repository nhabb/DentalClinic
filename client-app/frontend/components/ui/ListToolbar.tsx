"use client";

import { type ReactNode } from "react";
import { FaTimes } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { SearchInput } from "@/components/ui/SearchInput";
import { useTranslation } from "@/lib/i18n";

/* ──────────────────────────────────────────────────────────────────────────
 * ListToolbar — the one search / filter row used by every admin list page.
 *
 *   [leading] [Search…] Category [All ▾]  [All | In stock | Low]   8 / 20 items  Clear [trailing]
 *
 * One row on a wide screen, wrapping on a narrow one. A longer list of
 * values ("chips", e.g. categories or doctors) is a select; a short switch
 * ("segmented", e.g. a status) is a segmented control.
 * ────────────────────────────────────────────────────────────────────────── */

export interface ToolbarOption {
  value: string;
  label: string;
  /** Live count shown next to the label. */
  count?: number;
  /** Accepted for compatibility; filters show no icons. */
  icon?: ReactNode;
  /** Accepted for compatibility; options carry no status dot. */
  dot?: string;
}

export interface ToolbarGroup {
  key: string;
  /** Shown before the control, in sentence case. */
  label?: string;
  options: ToolbarOption[];
  value: string;
  onChange: (value: string) => void;
  /** "chips": a longer list, shown as a select. "segmented": a short switch. */
  variant?: "chips" | "segmented";
}

export interface ListToolbarProps {
  search?: { value: string; onChange: (value: string) => void; placeholder: string };
  /** Rendered before the search box, e.g. a date navigator. */
  leading?: ReactNode;
  /** Rendered at the end of the row, e.g. sort select or view toggle. */
  trailing?: ReactNode;
  /** Result tally: "shown / total unitLabel". */
  shown?: number;
  total?: number;
  unitLabel?: string;
  groups?: ToolbarGroup[];
  hasActiveFilters?: boolean;
  onClear?: () => void;
  clearLabel?: string;
  /**
   * Keep the bar pinned while the list scrolls. Default true. It pins to the
   * top of the page's own scrolling `main`, which starts under the header; a
   * page that scrolls the whole window passes false.
   */
  sticky?: boolean;
  className?: string;
}

/** Shared control styles so page-specific controls (selects, toggles) match the bar. */
export const toolbarSelectClass =
  "h-9 rounded-lg border border-ink-200 bg-card px-3 text-sm text-ink-800 transition-[border-color,box-shadow] hover:border-ink-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15";
export const toolbarIconButtonClass = (active: boolean) =>
  cn(
    "inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors",
    active ? "bg-card text-ink-900 ring-1 ring-ink-200" : "text-ink-500 hover:text-ink-900",
  );
// Too wide for a phone, it scrolls inside its own track instead of running past the page.
export const toolbarSegmentWrapClass =
  "inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg bg-ink-100 p-0.5 [scrollbar-width:none]";

const optionText = (o: ToolbarOption) => (o.count !== undefined ? `${o.label} (${o.count})` : o.label);

function Segment({ option, active, onClick }: { option: ToolbarOption; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-[13px] transition-colors",
        active ? "bg-card font-medium text-ink-900 ring-1 ring-ink-200" : "text-ink-600 hover:text-ink-900",
      )}
    >
      {option.label}
      {option.count !== undefined && <span className="text-xs tabular-nums text-ink-500">{option.count}</span>}
    </button>
  );
}

function FilterGroup({ group }: { group: ToolbarGroup }) {
  const { label, options, value, onChange, variant } = group;
  return (
    <div className="flex min-w-0 max-w-full items-center gap-2">
      {label && <span className="shrink-0 text-[13px] text-ink-500">{label}</span>}
      {variant === "segmented" ? (
        <div className={toolbarSegmentWrapClass} role="group" aria-label={label}>
          {options.map((o) => (
            <Segment key={o.value} option={o} active={value === o.value} onClick={() => onChange(o.value)} />
          ))}
        </div>
      ) : (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label}
          className={cn(toolbarSelectClass, "min-w-0 flex-1 md:max-w-[16rem] md:flex-none")}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {optionText(o)}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

export function ListToolbar({
  search,
  leading,
  trailing,
  shown,
  total,
  unitLabel,
  groups = [],
  hasActiveFilters = false,
  onClear,
  clearLabel,
  sticky = true,
  className,
}: ListToolbarProps) {
  const { t } = useTranslation();
  const visibleGroups = groups.filter((g) => g.options.length > 0);
  const showTally = typeof shown === "number" && typeof total === "number";

  return (
    <div
      className={cn(
        sticky ? "mb-4 md:sticky md:top-0 md:z-10 md:-mx-2 md:mb-0 md:bg-white md:px-2 md:pb-4 md:pt-2" : "mb-4",
        className,
      )}
    >
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
        {leading}
        {search && (
          <SearchInput
            value={search.value}
            onChange={search.onChange}
            placeholder={search.placeholder}
            className="md:min-w-[14rem] md:flex-1"
          />
        )}
        {visibleGroups.map((g) => (
          <FilterGroup key={g.key} group={g} />
        ))}
        {(showTally || (hasActiveFilters && onClear) || trailing) && (
          <div className="flex flex-wrap items-center gap-2 md:ms-auto">
            {showTally && (
              <span className="text-[13px] text-ink-500 tabular-nums">
                <span className="font-medium text-ink-800">{shown}</span>
                <span className="mx-1 text-ink-400">/</span>
                {total}
                {unitLabel && <span className="ms-1">{unitLabel}</span>}
              </span>
            )}
            {hasActiveFilters && onClear && (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[13px] text-ink-600 hover:bg-ink-100 hover:text-ink-900"
              >
                <FaTimes aria-hidden className="text-[10px]" />
                {clearLabel ?? t("common.clearFilters")}
              </button>
            )}
            {trailing}
          </div>
        )}
      </div>
    </div>
  );
}
