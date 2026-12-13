"use client";

import { useEffect, useState } from "react";
import { FaSearch, FaUser, FaUserPlus } from "react-icons/fa";
import { inputClass } from "@/components/ui/FormField";
import { cn } from "@/lib/utils";
import { useDebounced } from "@/lib/api/paged";
import { searchPatients, type PatientOption } from "@/lib/api/appointments";

/**
 * Finds a patient by name, phone or email; the API does the searching. With
 * `onNew`, someone not found can be added as a new patient, starting from
 * what was typed.
 */
export function PatientPicker({
  value,
  onChange,
  autoFocus,
  onNew,
}: {
  value: PatientOption | null;
  onChange: (patient: PatientOption | null) => void;
  autoFocus?: boolean;
  onNew?: (query: string) => void;
}) {
  const [query, setQuery] = useState("");
  const settled = useDebounced(query.trim(), 250);
  const [results, setResults] = useState<PatientOption[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (value || settled.length < 2) {
      setResults(null);
      return;
    }
    let alive = true;
    searchPatients(settled)
      .then((found) => {
        if (!alive) return;
        setResults(found);
        setFailed(false);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [settled, value]);

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2.5">
        <span className="flex min-w-0 items-center gap-2.5">
          <FaUser className="shrink-0 text-brand-500" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-ink-900">{value.name}</span>
            {(value.phone || value.email) && (
              <span className="block truncate text-xs text-ink-500" dir="ltr">
                {[value.phone, value.email].filter(Boolean).join(" · ")}
              </span>
            )}
          </span>
        </span>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="shrink-0 text-xs font-semibold text-brand-700 hover:underline"
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="relative">
        <FaSearch className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-xs text-ink-400" />
        <input
          type="search"
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, phone or email…"
          className={cn(inputClass, "ps-9")}
        />
      </div>
      {failed && <p className="mt-2 text-xs text-brick-700">Could not search patients. Try again.</p>}
      {results && results.length === 0 && !failed && (
        <p className="mt-2 text-xs text-ink-500">No patient matches “{settled}”.</p>
      )}
      {onNew && (
        <button
          type="button"
          onClick={() => onNew(query)}
          className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline"
        >
          <FaUserPlus className="text-xs" />
          {results && results.length === 0 && settled ? `Add “${settled}” as a new patient` : "New patient (name and phone only)"}
        </button>
      )}
      {results && results.length > 0 && (
        <ul className="mt-2 max-h-56 overflow-auto rounded-xl border border-ink-100">
          {results.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  onChange(p);
                  setQuery("");
                }}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-start hover:bg-ink-50"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink-900">{p.name}</span>
                  {p.email && <span className="block truncate text-xs text-ink-500">{p.email}</span>}
                </span>
                {p.phone && (
                  <span className="shrink-0 text-xs text-ink-500" dir="ltr">
                    {p.phone}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
