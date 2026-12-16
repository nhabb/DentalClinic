"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { FaBell, FaEdit, FaPause, FaPlay, FaTrash } from "react-icons/fa";
import { apiFetch } from "@/lib/api/client";
import { useTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField, inputClass } from "@/components/ui/FormField";
import { SupplierPicker } from "./SupplierPicker";
import {
  formatAmount,
  readError,
  todayIso,
  type ExpenseCategory,
  type Supplier,
} from "./expense-types";

/*
 * Repeating expenses: rent on the 1st, salaries at month end, cleaning every
 * Monday. On each due day the server turns a reminder into a PENDING expense
 * that sits in "To pay" until someone records the payment, so it cannot be
 * forgotten the way a notification can.
 */

type Repeat = "daily" | "weekly" | "monthly" | "quarterly" | "yearly";
type EndMode = "never" | "after" | "on";

type Reminder = {
  id: number;
  title: string;
  supplier: { id: number; name: string } | null;
  supplier_id: number | null;
  category: string;
  amount: number | null;
  repeat: Repeat;
  weekday: number | null;
  day_of_month: number | null;
  month_of_year: number | null;
  start_date: string;
  end_mode: EndMode;
  end_after_count: number | null;
  end_on_date: string | null;
  is_active: boolean;
  next_due_on: string | null;
  notes: string | null;
};

type Translate = (key: string) => string;

/** The choices of "Repeats", as word keys. */
const REPEATS: { value: Repeat; labelKey: string }[] = [
  { value: "daily", labelKey: "expRepeat.everyDay" },
  { value: "weekly", labelKey: "expRepeat.everyWeek" },
  { value: "monthly", labelKey: "expRepeat.everyMonth" },
  { value: "quarterly", labelKey: "expRepeat.every3Months" },
  { value: "yearly", labelKey: "expRepeat.everyYear" },
];

/** Weekday 0 (Sunday) to 6 and month 1 to 12, named in the page's language. 7 Jan 2024 was a Sunday. */
const weekdayName = (i: number, locale: string) =>
  new Date(2024, 0, 7 + i).toLocaleDateString(locale, { weekday: "long" });
const monthName = (m: number, locale: string) =>
  new Date(2024, m - 1, 1).toLocaleDateString(locale, { month: "long" });

const dayLabel = (d: number, t: Translate) =>
  d === 0 ? t("expRepeat.theLastDay") : t("expRepeat.dayN").replace("{n}", String(d));

/** "Every month on day 1", said the way a person would, in the page's language. */
export function describeRule(
  r: Pick<Reminder, "repeat" | "weekday" | "day_of_month" | "month_of_year">,
  t: Translate,
  locale: string,
) {
  switch (r.repeat) {
    case "daily":
      return t("expRepeat.everyDay");
    case "weekly":
      return t("expRepeat.everyWeekday").replace("{weekday}", weekdayName(r.weekday ?? 0, locale));
    case "monthly":
      return t("expRepeat.monthlyOn").replace("{day}", dayLabel(r.day_of_month ?? 1, t));
    case "quarterly":
      return t("expRepeat.quarterlyOn").replace("{day}", dayLabel(r.day_of_month ?? 1, t));
    case "yearly": {
      const month = monthName(r.month_of_year ?? 1, locale);
      return r.day_of_month === 0
        ? t("expRepeat.yearlyOnLastDay").replace("{month}", month)
        : t("expRepeat.yearlyOn").replace("{month}", month).replace("{day}", String(r.day_of_month));
    }
  }
}

const emptyForm = () => ({
  title: "",
  supplier_id: null as number | null,
  category: "rent",
  amountVaries: false,
  amount: "",
  repeat: "monthly" as Repeat,
  weekday: 1,
  day_of_month: 1,
  month_of_year: 1,
  start_date: todayIso(),
  end_mode: "never" as EndMode,
  end_after_count: "12",
  end_on_date: "",
  notes: "",
});

/* eslint-disable @typescript-eslint/no-explicit-any */
const mapReminder = (r: any): Reminder => ({
  ...r,
  id: Number(r.id),
  supplier_id: r.supplier_id != null ? Number(r.supplier_id) : null,
  supplier: r.supplier ? { id: Number(r.supplier.id), name: r.supplier.name } : null,
  amount: r.amount != null ? Number(r.amount) : null,
  start_date: String(r.start_date).slice(0, 10),
  end_on_date: r.end_on_date ? String(r.end_on_date).slice(0, 10) : null,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

interface RemindersPanelProps {
  categories: ExpenseCategory[];
  suppliers: Supplier[];
  onSupplierAdded: (s: Supplier) => void;
  /** Reminders changed; due ones may have become expenses. */
  onChanged: () => void;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export function RemindersPanel({
  categories,
  suppliers,
  onSupplierAdded,
  onChanged,
  canCreate,
  canEdit,
  canDelete,
}: RemindersPanelProps) {
  const { t, language } = useTranslation();
  const locale = language === "ar" ? "ar-LB" : language === "fr" ? "fr-FR" : "en-US";
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Reminder | "new" | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/expense-reminders");
      setReminders(res.ok ? ((await res.json()) as unknown[]).map(mapReminder) : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openNew = () => {
    setForm(emptyForm());
    setEditing("new");
  };

  const openEdit = (r: Reminder) => {
    setForm({
      title: r.title,
      supplier_id: r.supplier_id,
      category: r.category,
      amountVaries: r.amount == null,
      amount: r.amount != null ? String(r.amount) : "",
      repeat: r.repeat,
      weekday: r.weekday ?? 1,
      day_of_month: r.day_of_month ?? 1,
      month_of_year: r.month_of_year ?? 1,
      start_date: r.start_date,
      end_mode: r.end_mode,
      end_after_count: String(r.end_after_count ?? 12),
      end_on_date: r.end_on_date ?? "",
      notes: r.notes ?? "",
    });
    setEditing(r);
  };

  const save = async () => {
    if (!form.title.trim()) return toast.error(t("expRepeat.needTitle"));
    const amount = parseFloat(form.amount);
    if (!form.amountVaries && (!Number.isFinite(amount) || amount <= 0))
      return toast.error(t("expRepeat.needAmount"));
    if (form.end_mode === "on" && !form.end_on_date)
      return toast.error(t("expRepeat.needEndDate"));

    const body = {
      title: form.title.trim(),
      supplier_id: form.supplier_id,
      category: form.category,
      amount: form.amountVaries ? null : amount,
      repeat: form.repeat,
      weekday: form.repeat === "weekly" ? form.weekday : null,
      day_of_month: ["monthly", "quarterly", "yearly"].includes(form.repeat) ? form.day_of_month : null,
      month_of_year: form.repeat === "yearly" ? form.month_of_year : null,
      start_date: form.start_date,
      end_mode: form.end_mode,
      end_after_count: form.end_mode === "after" ? Number(form.end_after_count) : null,
      end_on_date: form.end_mode === "on" ? form.end_on_date : null,
      notes: form.notes.trim() || null,
    };
    setSaving(true);
    try {
      const res = await apiFetch(
        editing === "new" ? "/api/expense-reminders" : `/api/expense-reminders/${(editing as Reminder).id}`,
        { method: editing === "new" ? "POST" : "PATCH", body: JSON.stringify(body) },
      );
      if (!res.ok) {
        toast.error(await readError(res, t("expRepeat.saveFailed")));
        return;
      }
      toast.success(editing === "new" ? t("expRepeat.added") : t("expRepeat.saved"));
      setEditing(null);
      await load();
      onChanged();
    } finally {
      setSaving(false);
    }
  };

  const setActive = async (r: Reminder, active: boolean) => {
    const res = await apiFetch(`/api/expense-reminders/${r.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: active }),
    });
    if (!res.ok) return toast.error(await readError(res, t("expCommon.changeFailed")));
    await load();
    if (active) onChanged();
  };

  const remove = async (r: Reminder) => {
    if (!window.confirm(t("expRepeat.deleteConfirm").replace("{title}", r.title))) return;
    const res = await apiFetch(`/api/expense-reminders/${r.id}`, { method: "DELETE" });
    if (!res.ok) return toast.error(await readError(res, t("expRepeat.deleteFailed")));
    await load();
  };

  const categoryName = (key: string) => categories.find((c) => c.key === key)?.name ?? key;
  const set = <K extends keyof ReturnType<typeof emptyForm>>(k: K, v: ReturnType<typeof emptyForm>[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="space-y-4">
      {canCreate && reminders.length > 0 && (
        <div className="flex justify-end">
          <Button onClick={openNew}>{t("expRepeat.newTitle")}</Button>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">{t("common.loading")}</p>
      ) : reminders.length === 0 ? (
        <EmptyState
          icon={FaBell}
          title={t("expRepeat.empty")}
          action={canCreate ? <Button onClick={openNew}>{t("expRepeat.newTitle")}</Button> : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-ink-200 bg-white">
          <table className="table-cards w-full text-sm">
            <thead className="bg-ink-50/80 text-xs text-ink-500">
              <tr>
                <th className="px-4 py-3 text-start">{t("expRepeat.colExpense")}</th>
                <th className="px-4 py-3 text-start">{t("expRepeat.colRepeats")}</th>
                <th className="px-4 py-3 text-end">{t("expenses.amount")}</th>
                <th className="px-4 py-3 text-start">{t("expRepeat.colNext")}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {reminders.map((r) => (
                <tr key={r.id} className={r.is_active ? "" : "opacity-60"}>
                  <td className="card-title px-4 py-3">
                    <p className="font-medium text-gray-900">{r.title}</p>
                    <p className="text-xs text-gray-500">
                      {categoryName(r.category)}
                      {r.supplier ? ` · ${r.supplier.name}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{describeRule(r, t, locale)}</td>
                  <td className="px-4 py-3 text-end tabular-nums">
                    {r.amount == null ? <span className="text-gray-500">{t("expRepeat.varies")}</span> : formatAmount(r.amount)}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {!r.is_active ? t("expRepeat.paused") : r.next_due_on ?? t("expRepeat.ended")}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {canEdit && (
                        <>
                          <button type="button" title={t("common.edit")} onClick={() => openEdit(r)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-brand">
                            <FaEdit />
                          </button>
                          <button
                            type="button"
                            title={r.is_active ? t("expRepeat.pause") : t("expRepeat.resume")}
                            onClick={() => void setActive(r, !r.is_active)}
                            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                          >
                            {r.is_active ? <FaPause /> : <FaPlay />}
                          </button>
                        </>
                      )}
                      {canDelete && (
                        <button type="button" title={t("common.delete")} onClick={() => void remove(r)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-red-500">
                          <FaTrash />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? t("expRepeat.newTitle") : t("expRepeat.editTitle")}
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <FormField label={t("expRepeat.titleLabel")}>
            <input type="text" value={form.title} onChange={(e) => set("title", e.target.value)} placeholder={t("expRepeat.titlePlaceholder")} className={inputClass} />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label={t("expenses.category")}>
              <select value={form.category} onChange={(e) => set("category", e.target.value)} className={inputClass}>
                {categories
                  .filter((c) => c.is_active || c.key === form.category)
                  .map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
              </select>
            </FormField>
            <FormField label={t("inventory.supplier")}>
              <SupplierPicker
                suppliers={suppliers}
                value={form.supplier_id}
                onChange={(id) => set("supplier_id", id)}
                onAdded={onSupplierAdded}
                canAdd={canCreate}
              />
            </FormField>
          </div>
          <FormField label={t("expenses.amount")}>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              disabled={form.amountVaries}
              onChange={(e) => set("amount", e.target.value)}
              className={inputClass}
            />
            <label className="mt-1 flex items-center gap-2 text-xs text-gray-600">
              <input type="checkbox" checked={form.amountVaries} onChange={(e) => set("amountVaries", e.target.checked)} />
              {t("expRepeat.amountVaries")}
            </label>
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label={t("expRepeat.repeatsLabel")}>
              <select value={form.repeat} onChange={(e) => set("repeat", e.target.value as Repeat)} className={inputClass}>
                {REPEATS.map((r) => <option key={r.value} value={r.value}>{t(r.labelKey)}</option>)}
              </select>
            </FormField>
            {form.repeat === "weekly" && (
              <FormField label={t("expRepeat.onLabel")}>
                <select value={form.weekday} onChange={(e) => set("weekday", Number(e.target.value))} className={inputClass}>
                  {[0, 1, 2, 3, 4, 5, 6].map((i) => <option key={i} value={i}>{weekdayName(i, locale)}</option>)}
                </select>
              </FormField>
            )}
            {["monthly", "quarterly", "yearly"].includes(form.repeat) && (
              <FormField label={t("expRepeat.dayLabel")}>
                <select value={form.day_of_month} onChange={(e) => set("day_of_month", Number(e.target.value))} className={inputClass}>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}</option>)}
                  <option value={0}>{t("expRepeat.lastDayOfMonth")}</option>
                </select>
              </FormField>
            )}
          </div>
          {form.repeat === "yearly" && (
            <FormField label={t("expRepeat.monthLabel")}>
              <select value={form.month_of_year} onChange={(e) => set("month_of_year", Number(e.target.value))} className={inputClass}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>{monthName(m, locale)}</option>)}
              </select>
            </FormField>
          )}
          <div className="grid grid-cols-2 gap-4">
            <FormField label={t("expRepeat.startsOn")}>
              <input type="date" value={form.start_date} onChange={(e) => set("start_date", e.target.value)} className={inputClass} />
            </FormField>
            <FormField label={t("timeRange.ends")}>
              <select value={form.end_mode} onChange={(e) => set("end_mode", e.target.value as EndMode)} className={inputClass}>
                <option value="never">{t("expRepeat.never")}</option>
                <option value="after">{t("expRepeat.endAfter")}</option>
                <option value="on">{t("expRepeat.endOn")}</option>
              </select>
            </FormField>
          </div>
          {form.end_mode === "after" && (
            <FormField label={t("expRepeat.howManyTimes")}>
              <input type="number" min="1" value={form.end_after_count} onChange={(e) => set("end_after_count", e.target.value)} className={inputClass} />
            </FormField>
          )}
          {form.end_mode === "on" && (
            <FormField label={t("expRepeat.lastDay")}>
              <input type="date" min={form.start_date} value={form.end_on_date} onChange={(e) => set("end_on_date", e.target.value)} className={inputClass} />
            </FormField>
          )}
          <FormField label={t("expenses.notes")}>
            <input type="text" value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder={t("expRepeat.optional")} className={inputClass} />
          </FormField>
          <p className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">{describeRule(form, t, locale)}</p>
          <div className="flex justify-end gap-2 border-t border-gray-200 pt-3">
            <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>{t("common.cancel")}</Button>
            <Button onClick={() => void save()} disabled={saving}>{saving ? t("common.saving") : t("common.save")}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
