"use client";

import { useState } from "react";
import { FaTooth } from "react-icons/fa";
import { formatDateBeirut } from "@/lib/utils";
import { useDebounced, usePagedList } from "@/lib/api/paged";
import { EmptyState } from "@/components/ui/EmptyState";
import { ListGap } from "@/components/ui/ListGap";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { ShowMore } from "@/components/ui/ShowMore";
import { MONEY_KEY } from "@/components/billing/money-words";
import { useTranslation } from "@/lib/i18n";
import { money } from "./quote-doc";
import type { PatientOption } from "./NewInvoiceModal";

/*
 * Every patient's quote, in one list.
 *
 * This is the register — who has a plan, what its quote comes to, whether
 * they agreed — and nothing else. A plan is chart work, so it is built on the
 * chart; opening a row opens that patient's quote, where the lines are priced,
 * given to the patient and agreed.
 *
 * The API searches (the patient's name, phone or email, or the quote number)
 * and answers ten at a time, so the list costs the same in a clinic of any size.
 */

/** One row of the clinic-wide list. */
type PlanRow = {
  id: number | string;
  quote_number: string;
  accepted_at: string | null;
  updated_at: string;
  patient_id: number | string;
  patient: {
    id: number | string;
    users: { first_name: string; last_name: string; phone?: string | null };
  } | null;
  plan_total: number;
  line_count: number;
};

const nameOf = (r: PlanRow) =>
  r.patient ? `${r.patient.users.first_name} ${r.patient.users.last_name}` : "—";

export function QuotesPanel({
  onOpenPatient,
}: {
  /** Open that patient's quote. */
  onOpenPatient: (patient: PatientOption) => void;
}) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const list = usePagedList<PlanRow>({ path: "/api/quotes", params: { search: q }, map: (r) => r as PlanRow });
  const rows = list.rows;

  if (list.loading && rows.length === 0 && !q) return <LoadingSpinner label={t("monQuotes.loading")} />;

  return (
    <div className="space-y-4">
      <ListToolbar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: t("monQuotes.search"),
        }}
        shown={rows.length}
        total={list.total}
        unitLabel={t("monQuotes.unit")}
      />

      {rows.length === 0 ? (
        <ListGap list={list} what={t("monQuotes.what")}>
          {q ? (
            <EmptyState icon={FaTooth} title={t("monQuotes.noMatch").replace("{q}", q)} />
          ) : (
            <EmptyState icon={FaTooth} title={t("monQuotes.empty")} />
          )}
        </ListGap>
      ) : (
        <div className="overflow-hidden rounded-lg border border-ink-200 bg-white">
          <table className="table-cards w-full text-sm">
            <thead className="bg-ink-50/80 text-start text-xs text-ink-500">
              <tr>
                <th className="px-4 py-3 text-start">{t("billing.colPatient")}</th>
                <th className="px-4 py-3 text-start">{t(MONEY_KEY.quote)}</th>
                <th className="px-4 py-3 text-start">{t("monQuotes.items")}</th>
                <th className="px-4 py-3 text-end">{t(MONEY_KEY.quoteTotal)}</th>
                <th className="px-4 py-3 text-start">{t("monQuotes.agreed")}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((r) => (
                <tr
                  key={String(r.id)}
                  tabIndex={0}
                  aria-label={t("monQuotes.openOf").replace("{name}", nameOf(r))}
                  onClick={() =>
                    onOpenPatient({ id: Number(r.patient_id), label: nameOf(r) })
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onOpenPatient({ id: Number(r.patient_id), label: nameOf(r) });
                    }
                  }}
                  className="cursor-pointer transition-colors hover:bg-brand-50/60 focus-visible:bg-brand-50/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400"
                >
                  <td className="card-title px-4 py-3">
                    <span className="block font-medium text-gray-900">{nameOf(r)}</span>
                    {r.patient?.users.phone && (
                      <span className="block text-xs text-gray-500" dir="ltr">
                        {r.patient.users.phone}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">
                    {r.quote_number}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{r.line_count}</td>
                  <td className="px-4 py-3 text-end font-medium text-gray-900 tabular-nums">
                    ${money(r.plan_total)}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {r.accepted_at ? formatDateBeirut(r.accepted_at) : "—"}
                  </td>
                  <td className="card-hide px-4 py-3 text-end text-xs text-ink-400">
                    {/* The row itself opens the patient's money page. */}
                    {t("monCommon.openArrow")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <ShowMore shown={rows.length} total={list.total} loading={list.loadingMore} onClick={list.loadMore} />
        </div>
      )}
    </div>
  );
}
