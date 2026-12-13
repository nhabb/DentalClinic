"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FaChevronRight, FaSearch, FaWallet } from "react-icons/fa";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/FormField";
import { cn } from "@/lib/utils";
import { useDebounced } from "@/lib/api/paged";
import { searchPatients, type PatientOption } from "@/lib/api/appointments";

/**
 * Money's first section: find the patient, open their money file. Their
 * quote, invoices, payments and history are all there, with every act, so
 * this is the one way in for anything about one patient's money.
 */
export function FindPatient() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const settled = useDebounced(query.trim(), 250);
  const [results, setResults] = useState<PatientOption[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (settled.length < 2) {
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
  }, [settled]);

  const open = (id: number) => router.push(`/admin/billing/patient/${id}`);

  return (
    <section className="rounded-2xl border border-ink-200 bg-card">
      <header className="border-b border-ink-100 px-5 py-4">
        <h2 className="font-display text-base font-bold text-ink-900">Find a patient</h2>
        <p className="mt-0.5 text-sm text-ink-500">
          Their money file holds everything: the quote, invoices, payments and history, and every act on them.
        </p>
      </header>
      <div className="space-y-3 px-5 py-4">
        <div className="relative">
          <FaSearch className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-xs text-ink-400" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results?.length === 1) open(results[0].id);
            }}
            placeholder="Search by name, phone or email…"
            className={cn(inputClass, "h-11 ps-9")}
          />
        </div>

        {failed && <p className="text-sm text-brick-700">Could not search patients. Try again.</p>}

        {results === null && !failed && (
          <EmptyState
            icon={FaWallet}
            title="Type at least two letters or digits"
            description="Who owes, what came in and who holds prepaid money across the clinic are in the menu."
          />
        )}
        {results && results.length === 0 && !failed && (
          <p className="py-6 text-center text-sm text-ink-500">No patient matches “{settled}”.</p>
        )}
        {results && results.length > 0 && (
          <ul className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-100">
            {results.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => open(p.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-start hover:bg-ink-50"
                >
                  <Avatar name={p.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink-900">{p.name}</span>
                    {(p.phone || p.email) && (
                      <span className="block truncate text-xs text-ink-500" dir="ltr">
                        {[p.phone, p.email].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </span>
                  <FaChevronRight className="shrink-0 text-xs text-ink-300 rtl:rotate-180" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
