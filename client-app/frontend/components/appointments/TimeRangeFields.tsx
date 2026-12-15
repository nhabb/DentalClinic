"use client";

import { useCallback } from "react";
import { FormField, inputClass } from "@/components/ui/FormField";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { hhmm, toMinutes } from "@/lib/appointments/calendar";

/** Lengths offered as one click; any other is typed as the end time. */
const QUICK_LENGTHS = [15, 30, 45, 60, 90, 120];

/** "45 min", "1 h", "1 h 20 min", in the given units. */
export function lengthWords(minutes: number, units: { min: string; h: string } = { min: "min", h: "h" }): string {
  if (minutes < 60) return `${minutes} ${units.min}`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} ${units.h}${rest ? ` ${rest} ${units.min}` : ""}`;
}

/** lengthWords in the page's language. */
export function useLengthWords(): (minutes: number) => string {
  const { t } = useTranslation();
  return useCallback((minutes: number) => lengthWords(minutes, { min: t("units.min"), h: t("units.h") }), [t]);
}

/**
 * Why this start and length cannot be booked, or null: a word key
 * (timeRange.*) for t(). The API checks the same (5 minutes to 8 hours,
 * before midnight).
 */
export function lengthProblem(start: string, length: number): string | null {
  if (!start) return null;
  if (length < 5) return "timeRange.tooShort";
  if (length > 480) return "timeRange.tooLong";
  if (toMinutes(start) + length >= 24 * 60) return "timeRange.pastMidnight";
  return null;
}

/**
 * When an appointment starts and ends. The length follows the end time, so
 * any length works (10:00 to 11:20 is 80 minutes); the chips set the common
 * ones. Moving the start keeps the length.
 */
export function TimeRangeFields({
  start,
  length,
  onStart,
  onLength,
  startLabel,
}: {
  start: string;
  length: number;
  onStart: (start: string) => void;
  onLength: (minutes: number) => void;
  startLabel?: string;
}) {
  const { t } = useTranslation();
  const words = useLengthWords();
  const endMinutes = start ? toMinutes(start) + length : 0;
  const end = start && endMinutes > 0 && endMinutes < 24 * 60 ? hhmm(endMinutes) : "";

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-3">
        <FormField label={startLabel ?? t("timeRange.starts")} required>
          <input type="time" step={300} value={start} onChange={(e) => onStart(e.target.value)} className={inputClass} />
        </FormField>
        <FormField label={t("timeRange.ends")} required hint={length > 0 ? words(length) : undefined}>
          <input
            type="time"
            step={300}
            value={end}
            onChange={(e) => {
              if (start && e.target.value) onLength(toMinutes(e.target.value) - toMinutes(start));
            }}
            className={inputClass}
          />
        </FormField>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {QUICK_LENGTHS.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={length === m}
            onClick={() => onLength(m)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-xs tabular-nums transition-colors",
              length === m ? "border-brand-400 bg-brand-50 font-semibold text-brand-700" : "border-ink-200 text-ink-600 hover:bg-ink-50",
            )}
          >
            {words(m)}
          </button>
        ))}
      </div>
    </div>
  );
}
