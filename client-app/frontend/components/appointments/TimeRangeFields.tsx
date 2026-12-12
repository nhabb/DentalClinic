"use client";

import { FormField, inputClass } from "@/components/ui/FormField";
import { cn } from "@/lib/utils";
import { hhmm, toMinutes } from "@/lib/appointments/calendar";

/** Lengths offered as one click; any other is typed as the end time. */
const QUICK_LENGTHS = [15, 30, 45, 60, 90, 120];

/** "45 min", "1 h", "1 h 20 min". */
export function lengthWords(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ""}`;
}

/** Why this start and length cannot be booked, or null. The API checks the same (5 minutes to 8 hours, before midnight). */
export function lengthProblem(start: string, length: number): string | null {
  if (!start) return null;
  if (length < 5) return "The end must be at least 5 minutes after the start.";
  if (length > 480) return "An appointment can last at most 8 hours.";
  if (toMinutes(start) + length >= 24 * 60) return "The appointment must end before midnight (23:59 at the latest).";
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
  startLabel = "Starts",
}: {
  start: string;
  length: number;
  onStart: (start: string) => void;
  onLength: (minutes: number) => void;
  startLabel?: string;
}) {
  const endMinutes = start ? toMinutes(start) + length : 0;
  const end = start && endMinutes > 0 && endMinutes < 24 * 60 ? hhmm(endMinutes) : "";

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-3">
        <FormField label={startLabel} required>
          <input type="time" step={300} value={start} onChange={(e) => onStart(e.target.value)} className={inputClass} />
        </FormField>
        <FormField label="Ends" required hint={length > 0 ? lengthWords(length) : undefined}>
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
            {lengthWords(m)}
          </button>
        ))}
      </div>
    </div>
  );
}
