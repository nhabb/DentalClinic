"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FaChevronRight } from "react-icons/fa";
import { Avatar } from "@/components/ui/Avatar";
import { SearchInput } from "@/components/ui/SearchInput";
import { useDebounced, usePagedList } from "@/lib/api/paged";
import { searchPatients, type PatientOption } from "@/lib/api/appointments";
import { useTranslation } from "@/lib/i18n";
import { formatDateBeirut } from "@/lib/utils";
import { money } from "@/components/billing/quote-doc";

/** How many unpaid invoices the landing shows before "See all". */
const UNPAID_PREVIEW = 8;

type UnpaidRow = {
  id: number;
  invoice_number: string;
  patient_id: number;
  patient_name: string;
  remaining: number;
  due_date: string;
  days_overdue: number;
};

/**
 * Money's first section: find a patient and open their money file, where
 * every act lives. Until something is typed, it shows what the desk chases
 * most: the clinic's unpaid invoices, longest overdue first.
 */
export function FindPatient({ onShowUnpaid }: { onShowUnpaid?: () => void }) {
  const router = useRouter();
  const { t } = useTranslation();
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

  const unpaid = usePagedList<UnpaidRow>({
    path: "/api/billing/outstanding",
    params: {},
    pageSize: UNPAID_PREVIEW,
    map: (r: Record<string, unknown>) => ({
      id: Number(r.id),
      invoice_number: String(r.invoice_number ?? ""),
      patient_id: Number(r.patient_id),
      patient_name: String(r.patient_name ?? ""),
      remaining: Number(r.remaining ?? 0),
      due_date: String(r.due_date ?? ""),
      days_overdue: Number(r.days_overdue ?? 0),
    }),
  });

  const open = (id: number, section?: string) =>
    router.push(`/admin/billing/patient/${id}${section ? `?section=${section}` : ""}`);
  const searching = settled.length >= 2;

  return (
    <div className="space-y-8">
      <section aria-labelledby="find-patient-title" className="space-y-3">
        <h2 id="find-patient-title" className="text-base font-semibold text-ink-900">
          {t("money.findPatient")}
        </h2>
        <SearchInput
          value={query}
          onChange={setQuery}
          autoFocus
          size="lg"
          onKeyDown={(e) => {
            if (e.key === "Enter" && results?.length === 1) open(results[0].id);
          }}
          placeholder={t("money.findPatientPlaceholder")}
        />

        {failed && <p className="text-sm text-brick-700">{t("money.searchFailed")}</p>}

        {searching && results && results.length === 0 && !failed && (
          <p className="py-2 text-sm text-ink-500">
            {t("money.noPatientMatches")} “{settled}”.
          </p>
        )}
        {searching && results && results.length > 0 && (
          <ul className="divide-y divide-ink-100 overflow-hidden rounded-lg border border-ink-200 bg-card">
            {results.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => open(p.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-start hover:bg-ink-50"
                >
                  <Avatar name={p.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink-900">{p.name}</span>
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
      </section>

      {/* Nothing typed yet: the invoices the desk chases, so the page opens on work. */}
      {!searching && (
        <section aria-labelledby="unpaid-preview-title">
          <div className="mb-2 flex items-baseline justify-between gap-3 border-b border-ink-200 pb-2">
            <h2 id="unpaid-preview-title" className="text-base font-semibold text-ink-900">
              {t("money.unpaidInvoices")}
              {unpaid.total > 0 && (
                <span className="ms-2 text-sm font-normal tabular-nums text-ink-500">{unpaid.total}</span>
              )}
            </h2>
            {onShowUnpaid && unpaid.total > unpaid.rows.length && (
              <button
                type="button"
                onClick={onShowUnpaid}
                className="text-sm font-medium text-brand-700 hover:underline"
              >
                {t("money.seeAll")}
              </button>
            )}
          </div>
          {unpaid.loading && unpaid.rows.length === 0 ? (
            <p className="py-4 text-sm text-ink-500">{t("common.loading")}</p>
          ) : unpaid.rows.length === 0 ? (
            <p className="py-4 text-sm text-ink-500">{t("money.nothingUnpaid")}</p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {unpaid.rows.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => open(r.patient_id, "payments")}
                    className="flex w-full items-center gap-4 px-1 py-2.5 text-start hover:bg-ink-50"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink-900">{r.patient_name}</span>
                      <span className="block truncate text-xs text-ink-500">
                        <span className="font-mono">{r.invoice_number}</span>
                        {" · "}
                        {r.days_overdue > 0 ? (
                          <span className="text-brick-700">
                            {t("money.daysOverdue").replace("{n}", String(r.days_overdue))}
                          </span>
                        ) : (
                          <>
                            {t("money.due")} {formatDateBeirut(r.due_date)}
                          </>
                        )}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-900">
                      ${money(r.remaining)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
