"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, inputClass } from "@/components/ui/FormField";
import { ErrorNote } from "@/components/console/ErrorNote";
import { ApiError, post } from "@/lib/api";
import { formatDate } from "@/lib/format";
import {
  MANUAL_METHODS,
  METHOD_LABEL,
  coveragePreview,
  planMonths,
  platformToday,
  type ClinicSubscription,
  type PaymentMethod,
  type Plan,
} from "@/lib/billing";

/**
 * Money received from a clinic (bank transfer, Whish, OMT, cash). The paid-until
 * date it produces is shown before saving, computed with the API's own rule:
 * continue from the day after the current paid-until.
 */
export function RecordPaymentModal({
  organizationId,
  clinicName,
  subscription,
  plans,
  isOpen,
  onClose,
  onSaved,
}: {
  organizationId: string;
  clinicName: string;
  subscription: ClinicSubscription;
  plans: Plan[];
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const offered = plans.filter((p) => p.is_active || p.id === subscription.plan?.id);
  const [planId, setPlanId] = useState("");
  // A plan with a yearly price can be paid for twelve months at once.
  const [yearly, setYearly] = useState(false);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [method, setMethod] = useState<PaymentMethod>("bank_transfer");
  const [reference, setReference] = useState("");
  const [paidAt, setPaidAt] = useState(platformToday());
  const [months, setMonths] = useState("1");
  const [from, setFrom] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const choosePlan = (id: string, byYear = yearly) => {
    setPlanId(id);
    const plan = plans.find((p) => p.id === id);
    const year = byYear && plan?.yearly_price != null;
    setYearly(year);
    if (plan) {
      setAmount(String(year ? plan.yearly_price : plan.price));
      setCurrency(plan.currency);
      setMonths(String(year ? 12 : planMonths(plan)));
    }
  };
  const chosenPlan = plans.find((p) => p.id === planId);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    setReference("");
    setNote("");
    setFrom("");
    setPaidAt(platformToday());
    setMethod("bank_transfer");
    const start = subscription.plan?.id ?? offered[0]?.id ?? "";
    if (start) choosePlan(start, false);
    else {
      setPlanId("");
      setAmount("");
      setMonths("1");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const monthsNumber = Math.max(1, Math.min(36, Number(months) || 1));
  const period = useMemo(
    () => coveragePreview(subscription, paidAt, monthsNumber, from || undefined),
    [subscription, paidAt, monthsNumber, from],
  );
  const newPaidUntil =
    subscription.paid_until &&
    !subscription.canceled_at &&
    subscription.status !== "trial_ended" &&
    !subscription.is_free &&
    subscription.paid_until > period.end
      ? subscription.paid_until
      : period.end;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await post(`/organizations/${organizationId}/subscription/payments`, {
        amount: Number(amount),
        currency: currency.trim().toUpperCase(),
        method,
        reference: reference.trim() || undefined,
        paid_at: paidAt,
        months: monthsNumber,
        period_start: from || undefined,
        plan_id: planId || undefined,
        note: note.trim() || undefined,
      });
      toast.success(`Payment recorded. ${clinicName} is paid until ${formatDate(newPaidUntil)}.`);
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
      title="Record payment"
      description={`Money received from ${clinicName}.`}
      maxWidth="max-w-xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-ink-600">
            Paid until becomes <span className="font-medium tabular-nums text-ink-900">{formatDate(newPaidUntil)}</span>
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form="payment-form" disabled={busy || !amount}>
              {busy ? "Saving…" : "Record payment"}
            </Button>
          </div>
        </div>
      }
    >
      <form id="payment-form" onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {subscription.is_free && (
          <p className="rounded-md bg-honey-50 px-3 py-2 text-[13px] text-honey-800 sm:col-span-2">
            {clinicName} is a free clinic. Recording a payment makes it a paying clinic from today.
          </p>
        )}
        {error && (
          <div className="sm:col-span-2">
            <ErrorNote message={error} />
          </div>
        )}
        <FormField label="Plan" className="sm:col-span-2" hint={offered.length ? undefined : "No plans yet: add one on the Billing page, or record the amount without a plan."}>
          <select value={planId} onChange={(e) => choosePlan(e.target.value)} className={inputClass}>
            <option value="">No plan</option>
            {offered.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.price} {p.currency}
              </option>
            ))}
          </select>
        </FormField>
        {chosenPlan?.yearly_price != null && (
          <FormField label="Paying for" className="sm:col-span-2">
            <div role="radiogroup" className="inline-flex rounded-lg border border-ink-200 p-0.5 text-sm">
              {[false, true].map((y) => (
                <button
                  key={String(y)}
                  type="button"
                  role="radio"
                  aria-checked={yearly === y}
                  onClick={() => choosePlan(planId, y)}
                  className={`rounded-md px-3 py-1.5 ${yearly === y ? "bg-brand-600 font-medium text-white" : "text-ink-700 hover:bg-ink-50"}`}
                >
                  {y ? `A year · ${chosenPlan.yearly_price} ${chosenPlan.currency}` : `A month · ${chosenPlan.price} ${chosenPlan.currency}`}
                </button>
              ))}
            </div>
          </FormField>
        )}
        <FormField label="Amount received" required>
          <Input type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </FormField>
        <FormField label="Currency">
          <Input value={currency} onChange={(e) => setCurrency(e.target.value)} maxLength={3} />
        </FormField>
        <FormField label="Paid by" required>
          <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className={inputClass}>
            {MANUAL_METHODS.map((m) => (
              <option key={m} value={m}>
                {METHOD_LABEL[m]}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Reference" hint="Transfer or receipt number">
          <Input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={120} />
        </FormField>
        <FormField label="Received on" required>
          <Input type="date" value={paidAt} max={platformToday()} onChange={(e) => setPaidAt(e.target.value)} required />
        </FormField>
        <FormField label="Covers (months)" required>
          <Input type="number" min="1" max="36" value={months} onChange={(e) => setMonths(e.target.value)} required />
        </FormField>
        <FormField
          label="Starting from"
          hint={from ? "Set by hand" : `Automatic: ${formatDate(period.start)}`}
          className="sm:col-span-2"
        >
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </FormField>
        <FormField label="Note" className="sm:col-span-2">
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </FormField>
      </form>
    </Modal>
  );
}
