"use client";

import { useMemo, useState } from "react";
import { FaCheck, FaSearch, FaTimes, FaTrash } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type WorkStatus = "completed" | "planned" | "missing";

export interface PendingWork {
  /** FDI number, "" for a charge that is about no tooth. */
  tooth: string;
  procedure: string;
  status: WorkStatus;
  notes: string;
}

const STATUSES: { value: WorkStatus; labelKey: string }[] = [
  { value: "planned", labelKey: "dentalChart.plannedStatus" },
  { value: "completed", labelKey: "dentalChart.completed" },
  { value: "missing", labelKey: "dentalChart.missingStatus" },
];

const FIELD =
  "w-full rounded-lg border border-ink-200 bg-card px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15";

/**
 * Recording work on the dental plan, in the order it happens: the teeth
 * (picked on the chart), what was done, the treatment, a note, then Add. The
 * work then waits in `WorkToSave`, which the page shows under the chart,
 * until it is saved with the visit's date. Stays in view beside the chart.
 */
export function RecordWorkPanel({
  selectedTeeth,
  onToggleTooth,
  onClearTeeth,
  treatments,
  form,
  onProcedure,
  onStatus,
  onNotes,
  onAdd,
}: {
  selectedTeeth: string[];
  onToggleTooth: (tooth: string) => void;
  onClearTeeth: () => void;
  treatments: string[];
  form: { procedure: string; status: WorkStatus; notes: string };
  onProcedure: (procedure: string) => void;
  onStatus: (status: WorkStatus) => void;
  onNotes: (notes: string) => void;
  /** Adds the form for the selected teeth, or as one charge about no tooth. */
  onAdd: (noTooth?: boolean) => void;
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const missing = form.status === "missing";
  const teeth = [...selectedTeeth].sort();

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? treatments.filter((p) => p.toLowerCase().includes(q)) : treatments;
  }, [treatments, query]);

  return (
    // top-20 keeps it below the pinned page header.
    <aside className="lg:sticky lg:top-20">
      <section className="rounded-lg border border-ink-200 bg-card">
        <h3 className="border-b border-ink-200 px-4 py-3 text-sm font-semibold text-ink-900">{t("dentalChart.addWork")}</h3>

        <div className="space-y-4 p-4">
          {/* 1. The teeth, picked on the chart. */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-ink-500">{t("dentalChart.teeth")}</p>
              {teeth.length > 0 && (
                <button type="button" onClick={onClearTeeth} className="text-xs font-medium text-ink-500 hover:text-ink-900">
                  {t("dentalChart.clearSelection")}
                </button>
              )}
            </div>
            {teeth.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {teeth.map((tooth) => (
                  <button
                    key={tooth}
                    type="button"
                    onClick={() => onToggleTooth(tooth)}
                    title={t("common.remove")}
                    className="inline-flex items-center gap-1 rounded-md bg-brand-600 px-2 py-0.5 text-sm font-semibold tabular-nums text-white hover:bg-brand-700"
                  >
                    {tooth}
                    <FaTimes aria-hidden className="text-[9px] opacity-80" />
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-sm text-ink-500">{t("dentalChart.selectTeethHint")}</p>
            )}
          </div>

          {/* 2. What was done to them. */}
          <div role="radiogroup" aria-label={t("common.status")} className="grid grid-cols-3 gap-0.5 rounded-lg bg-ink-100 p-0.5">
            {STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={form.status === s.value}
                onClick={() => onStatus(s.value)}
                className={cn(
                  "rounded-md px-2 py-1.5 text-sm font-medium transition-colors",
                  form.status === s.value ? "bg-card text-ink-900 ring-1 ring-ink-200" : "text-ink-500 hover:text-ink-900",
                )}
              >
                {t(s.labelKey)}
              </button>
            ))}
          </div>

          {/* 3. The treatment: one row each, tall enough for a thumb on a phone, with a search for a long list. */}
          {missing ? (
            <p className="text-sm text-ink-500">{t("dentalChart.missingHint")}</p>
          ) : (
            <div>
              <p className="text-xs font-medium text-ink-500">{t("dentalChart.procedure")}</p>
              {treatments.length > 8 && (
                <div className="relative mt-1.5">
                  <FaSearch aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-xs text-ink-400" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t("dentalChart.findTreatment")}
                    className={cn(FIELD, "ps-8")}
                  />
                </div>
              )}
              <div
                role="radiogroup"
                aria-label={t("dentalChart.procedure")}
                className="mt-2 max-h-64 divide-y divide-ink-100 overflow-y-auto overscroll-contain rounded-lg border border-ink-200"
              >
                {shown.map((p) => {
                  const picked = p === form.procedure;
                  return (
                    <button
                      key={p}
                      type="button"
                      role="radio"
                      aria-checked={picked}
                      onClick={() => onProcedure(p)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 px-3 py-3 text-start text-sm transition-colors sm:py-2",
                        picked ? "bg-brand-50 font-medium text-brand-800" : "text-ink-700 hover:bg-ink-50 hover:text-ink-900",
                      )}
                    >
                      <span className="min-w-0 truncate">{p}</span>
                      {picked && <FaCheck aria-hidden className="shrink-0 text-xs text-brand-600" />}
                    </button>
                  );
                })}
                {shown.length === 0 && <p className="px-3 py-3 text-sm text-ink-500">{t("dentalChart.noTreatmentMatch")}</p>}
              </div>
            </div>
          )}

          {/* 4. A note, then add. */}
          <input
            type="text"
            value={form.notes}
            onChange={(e) => onNotes(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && teeth.length > 0) onAdd();
            }}
            placeholder={t("dentalChart.notesPlaceholder")}
            className={FIELD}
          />
          <Button className="w-full" disabled={teeth.length === 0} onClick={() => onAdd()}>
            {t("dentalChart.addToList")}
            {teeth.length > 0 ? ` (${teeth.length})` : ""}
          </Button>
          {/* A charge about no tooth: a consultation, a product, a missed-appointment fee. */}
          {teeth.length === 0 && !missing && (
            <button type="button" onClick={() => onAdd(true)} className="w-full text-sm font-medium text-brand-700 hover:underline">
              {t("dentalChart.generalCharge")}
            </button>
          )}
        </div>
      </section>
    </aside>
  );
}

/**
 * The work added but not saved yet, under the chart it was picked on: one
 * row each, then the visit's date, its notes and Save on one line (stacked on
 * a phone). Shows nothing while the list is empty.
 */
export function WorkToSave({
  items,
  onRemoveItem,
  workDate,
  onWorkDate,
  workNotes,
  onWorkNotes,
  canSave,
  saving,
  onSave,
  className,
}: {
  items: PendingWork[];
  onRemoveItem: (index: number) => void;
  workDate: string;
  onWorkDate: (date: string) => void;
  workNotes: string;
  onWorkNotes: (notes: string) => void;
  canSave: boolean;
  saving: boolean;
  onSave: () => void;
  className?: string;
}) {
  const { t } = useTranslation();
  if (items.length === 0) return null;
  const statusLabel = (status: WorkStatus) => t(STATUSES.find((s) => s.value === status)?.labelKey ?? "");

  return (
    <section className={cn("rounded-lg border border-ink-200 bg-card", className)}>
      <h3 className="border-b border-ink-200 px-4 py-3 text-sm font-semibold text-ink-900">
        {t("dentalChart.pendingWork")} <span className="font-normal text-ink-500">({items.length})</span>
      </h3>
      <ul className="max-h-72 divide-y divide-ink-100 overflow-y-auto">
        {items.map((item, index) => (
          <li key={`${item.tooth}-${item.procedure}-${index}`} className="flex items-center gap-3 px-4 py-2.5 text-sm">
            <span className="w-8 shrink-0 font-semibold tabular-nums text-ink-900">{item.tooth || "—"}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-ink-900">
                {item.status === "missing" ? t("dentalChart.missingTooth") : item.procedure}
              </span>
              <span className="block truncate text-xs text-ink-500">
                {statusLabel(item.status)}
                {item.notes ? ` · ${item.notes}` : ""}
              </span>
            </span>
            <button
              type="button"
              onClick={() => onRemoveItem(index)}
              title={t("common.remove")}
              aria-label={t("common.remove")}
              className="shrink-0 rounded-md p-1.5 text-ink-400 hover:bg-ink-100 hover:text-brick-600"
            >
              <FaTrash aria-hidden className="text-xs" />
            </button>
          </li>
        ))}
      </ul>
      <div className="grid gap-3 border-t border-ink-200 p-4 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-end">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-500">{t("common.date")}</span>
          <input type="date" value={workDate} onChange={(e) => onWorkDate(e.target.value)} className={FIELD} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-500">{t("dentalChart.visitNotes")}</span>
          <input type="text" value={workNotes} onChange={(e) => onWorkNotes(e.target.value)} className={FIELD} />
        </label>
        {canSave && (
          <Button className="w-full sm:w-auto" disabled={saving} onClick={onSave}>
            {saving && (
              <span aria-hidden className="me-2 h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
            )}
            {t("dentalChart.saveWork")}
          </Button>
        )}
      </div>
    </section>
  );
}
