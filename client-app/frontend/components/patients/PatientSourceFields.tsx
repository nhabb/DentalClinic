"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { useClinicList } from "@/lib/useClinicList";

/**
 * How the patient found the clinic: one click on a source from the clinic's
 * own list (Settings → Lists → Patient sources), and free words for who or
 * which campaign. A source the clinic has since hidden still shows on a file
 * that has it, so editing never drops it by accident.
 */
export function PatientSourceFields({
  source,
  detail,
  onSource,
  onDetail,
}: {
  source: string;
  detail: string;
  onSource: (key: string) => void;
  onDetail: (detail: string) => void;
}) {
  const items = useClinicList("patient-sources", { includeHidden: true });
  const offered = (items ?? []).filter((i) => i.is_active || i.key === source);

  const chip = (selected: boolean) =>
    cn(
      "rounded-full border px-3 py-1.5 text-sm transition-colors",
      selected ? "border-brand-400 bg-brand-50 font-semibold text-brand-700" : "border-ink-200 text-ink-600 hover:bg-ink-50",
    );

  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="How they found the clinic" className="flex flex-wrap gap-2">
        {items === null && <span className="text-sm text-ink-400">Loading…</span>}
        {offered.map((i) => (
          <button
            key={i.key}
            type="button"
            role="radio"
            aria-checked={source === i.key}
            onClick={() => onSource(source === i.key ? "" : i.key)}
            className={chip(source === i.key)}
          >
            {i.label}
          </button>
        ))}
        {items !== null && (
          <button type="button" role="radio" aria-checked={!source} onClick={() => onSource("")} className={chip(!source)}>
            Not asked
          </button>
        )}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Details</label>
        <input
          type="text"
          value={detail}
          maxLength={120}
          onChange={(e) => onDetail(e.target.value)}
          placeholder="e.g. Referred by Maya Haddad, or the summer Instagram ad"
          className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
        />
        <p className="mt-1 text-xs text-ink-500">
          Optional. The sources are the clinic&apos;s own:{" "}
          <Link href="/admin/settings/lists?tab=sources" className="font-medium text-brand-700 hover:underline">
            edit them in Settings
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
