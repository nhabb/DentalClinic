"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/FormField";
import { ErrorNote } from "@/components/console/ErrorNote";
import { ApiError, patch, post } from "@/lib/api";
import type { Interval, Plan } from "@/lib/billing";

const empty = { name: "", price: "", currency: "USD", interval: "month" as Interval, interval_count: "1", description: "", sort_order: "0" };

/** Add a plan, or change one: name, price, period, description, order. */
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    setForm(
      plan
        ? {
            name: plan.name,
            price: String(plan.price),
            currency: plan.currency,
            interval: plan.interval,
            interval_count: String(plan.interval_count),
            description: plan.description ?? "",
            sort_order: String(plan.sort_order),
          }
        : empty,
    );
  }, [isOpen, plan]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const body = {
      name: form.name.trim(),
      price: Number(form.price),
      currency: form.currency.trim().toUpperCase(),
      interval: form.interval,
      interval_count: Number(form.interval_count),
      description: form.description.trim() || undefined,
      sort_order: Number(form.sort_order) || 0,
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
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Monthly" required maxLength={60} />
        </FormField>
        <FormField label="Price" required>
          <Input type="number" min="0" step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} required />
        </FormField>
        <FormField label="Currency" hint="Three letters, e.g. USD">
          <Input value={form.currency} onChange={(e) => set("currency", e.target.value)} maxLength={3} />
        </FormField>
        <FormField label="Billed every" required>
          <Input type="number" min="1" max="36" value={form.interval_count} onChange={(e) => set("interval_count", e.target.value)} required />
        </FormField>
        <FormField label="Period" required>
          <select
            value={form.interval}
            onChange={(e) => set("interval", e.target.value)}
            className="h-10 w-full rounded-xl border border-ink-300 bg-card px-3 text-sm text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="month">Month(s)</option>
            <option value="year">Year(s)</option>
          </select>
        </FormField>
        <FormField label="Description" hint="One line shown with the price" className="sm:col-span-2">
          <Input value={form.description} onChange={(e) => set("description", e.target.value)} maxLength={300} />
        </FormField>
        <FormField label="Order" hint="Smallest first on the price list">
          <Input type="number" value={form.sort_order} onChange={(e) => set("sort_order", e.target.value)} />
        </FormField>
      </form>
    </Modal>
  );
}
