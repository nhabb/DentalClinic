"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, inputClass } from "@/components/ui/FormField";
import { ErrorNote } from "@/components/console/ErrorNote";
import { ApiError, patch, post } from "@/lib/api";
import { PLAN_FEATURES, type Interval, type Plan } from "@/lib/billing";

const empty = {
  name: "",
  price: "",
  yearly_price: "",
  currency: "USD",
  interval: "month" as Interval,
  interval_count: "1",
  description: "",
  sort_order: "0",
  max_patients: "",
  max_staff: "",
  max_branches: "",
};

/** An empty box is "no limit" (or "not offered yearly"): sent as null, so editing can clear it. */
const orNull = (value: string): number | null => (value.trim() === "" ? null : Number(value));
const text = (n: number | null) => (n === null ? "" : String(n));

/**
 * Add a plan, or change one: name, price, period, what it includes (the
 * features beyond the core) and its limits on patients, staff accounts and
 * branches. A changed plan reaches its clinics within a minute.
 */
export function PlanModal({
  plan,
  isOpen,
  onClose,
  onSaved,
}: {
  plan: Plan | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(empty);
  const [features, setFeatures] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const toggle = (key: string) =>
    setFeatures((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    setForm(
      plan
        ? {
            name: plan.name,
            price: String(plan.price),
            yearly_price: text(plan.yearly_price),
            currency: plan.currency,
            interval: plan.interval,
            interval_count: String(plan.interval_count),
            description: plan.description ?? "",
            sort_order: String(plan.sort_order),
            max_patients: text(plan.max_patients),
            max_staff: text(plan.max_staff),
            max_branches: text(plan.max_branches),
          }
        : empty,
    );
    setFeatures(plan?.features ?? []);
  }, [isOpen, plan]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const body = {
      name: form.name.trim(),
      price: Number(form.price),
      yearly_price: orNull(form.yearly_price),
      currency: form.currency.trim().toUpperCase(),
      interval: form.interval,
      interval_count: Number(form.interval_count),
      description: form.description.trim() || undefined,
      sort_order: Number(form.sort_order) || 0,
      // In the catalog's order, whatever order they were ticked in.
      features: PLAN_FEATURES.map((f) => f.key).filter((k) => features.includes(k)),
      max_patients: orNull(form.max_patients),
      max_staff: orNull(form.max_staff),
      max_branches: orNull(form.max_branches),
    };
    try {
      if (plan) await patch(`/plans/${plan.id}`, body);
      else await post("/plans", body);
      toast.success(plan ? "Plan saved" : "Plan added");
      onClose();
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Request failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={plan ? `Edit ${plan.name}` : "Add plan"}
      description="Plans appear on basmaflow.com and in each clinic's Subscription page."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="plan-form" disabled={busy}>
            {busy ? "Saving…" : plan ? "Save changes" : "Add plan"}
          </Button>
        </div>
      }
    >
      <form id="plan-form" onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {error && (
          <div className="sm:col-span-2">
            <ErrorNote message={error} />
          </div>
        )}
        <FormField label="Name" required className="sm:col-span-2">
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Essential" required maxLength={60} />
        </FormField>
        <FormField label="Price" required hint="For one period">
          <Input type="number" min="0" step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} required />
        </FormField>
        <FormField label="Yearly price" hint="Twelve months at once; empty = not offered">
          <Input type="number" min="0" step="0.01" value={form.yearly_price} onChange={(e) => set("yearly_price", e.target.value)} />
        </FormField>
        <FormField label="Billed every" required>
          <Input type="number" min="1" max="36" value={form.interval_count} onChange={(e) => set("interval_count", e.target.value)} required />
        </FormField>
        <FormField label="Period" required>
          <select value={form.interval} onChange={(e) => set("interval", e.target.value)} className={inputClass}>
            <option value="month">Month(s)</option>
            <option value="year">Year(s)</option>
          </select>
        </FormField>
        <FormField label="Currency" hint="Three letters, e.g. USD">
          <Input value={form.currency} onChange={(e) => set("currency", e.target.value)} maxLength={3} />
        </FormField>
        <FormField label="Order" hint="Smallest first on the price list">
          <Input type="number" value={form.sort_order} onChange={(e) => set("sort_order", e.target.value)} />
        </FormField>

        <fieldset className="sm:col-span-2">
          <legend className="text-sm font-medium text-ink-800">Includes</legend>
          <p className="mt-0.5 text-xs text-ink-500">
            Every plan has appointments, patients, the Dental Plan, documents, quotes, invoices and payments.
          </p>
          <div className="mt-2 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {PLAN_FEATURES.map((f) => (
              <label key={f.key} className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-800">
                <input
                  type="checkbox"
                  className="size-4 accent-brand-600"
                  checked={features.includes(f.key)}
                  onChange={() => toggle(f.key)}
                />
                {f.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:col-span-2 sm:grid-cols-3">
          <FormField label="Max patients" hint="Empty = no limit">
            <Input type="number" min="1" value={form.max_patients} onChange={(e) => set("max_patients", e.target.value)} />
          </FormField>
          <FormField label="Max staff accounts" hint="Empty = no limit">
            <Input type="number" min="1" value={form.max_staff} onChange={(e) => set("max_staff", e.target.value)} />
          </FormField>
          <FormField label="Max branches" hint="Empty = no limit">
            <Input type="number" min="1" value={form.max_branches} onChange={(e) => set("max_branches", e.target.value)} />
          </FormField>
        </div>

        <FormField label="Description" hint="One line shown with the price" className="sm:col-span-2">
          <Input value={form.description} onChange={(e) => set("description", e.target.value)} maxLength={300} />
        </FormField>
      </form>
    </Modal>
  );
}
