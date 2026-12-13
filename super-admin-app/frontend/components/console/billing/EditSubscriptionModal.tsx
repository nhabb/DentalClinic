"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/FormField";
import { ErrorNote } from "@/components/console/ErrorNote";
import { ApiError, put } from "@/lib/api";
import type { ClinicSubscription, Plan } from "@/lib/billing";

const SELECT =
  "h-10 w-full rounded-xl border border-ink-300 bg-card px-3 text-sm text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20";

/** The clinic's plan, a hand correction of paid-until, free or not, cancelling, and a note. */
export function EditSubscriptionModal({
  organizationId,
  subscription,
  plans,
  isOpen,
  onClose,
  onSaved,
}: {
  organizationId: string;
  subscription: ClinicSubscription;
  plans: Plan[];
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [planId, setPlanId] = useState("");
  const [paidUntil, setPaidUntil] = useState("");
  const [canceled, setCanceled] = useState(false);
  const [free, setFree] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    setPlanId(subscription.plan?.id ?? "");
    setPaidUntil(subscription.paid_until ?? "");
    setCanceled(subscription.canceled_at !== null);
    setFree(subscription.is_free);
    setNote(subscription.note ?? "");
  }, [isOpen, subscription]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await put(`/organizations/${organizationId}/subscription`, {
        plan_id: planId || null,
        paid_until: paidUntil || null,
        canceled,
        free,
        note: note.trim() || null,
      });
      toast.success("Subscription saved");
      onClose();
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Request failed");
    } finally {
      setBusy(false);
    }
  };

  const offered = plans.filter((p) => p.is_active || p.id === subscription.plan?.id);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit subscription"
      description="To extend paid-until for money received, record a payment instead."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="subscription-form" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </Button>
        </div>
      }
    >
      <form id="subscription-form" onSubmit={submit} className="grid grid-cols-1 gap-4">
        {error && <ErrorNote message={error} />}
        <FormField label="Plan">
          <select value={planId} onChange={(e) => setPlanId(e.target.value)} className={SELECT}>
            <option value="">No plan</option>
            {offered.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.price} {p.currency}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Paid until" hint="A correction by hand, e.g. a free month agreed with the clinic">
          <Input type="date" value={paidUntil} onChange={(e) => setPaidUntil(e.target.value)} />
        </FormField>
        <label className="flex items-start gap-3 rounded-xl border border-ink-200 p-3">
          <input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} className="mt-0.5 size-4 accent-brand-600" />
          <span>
            <span className="block text-sm font-semibold text-ink-900">Free clinic</span>
            <span className="block text-xs text-ink-500">
              Basmaflow does not charge this clinic: it reads Free and is never due or overdue. Recording a payment ends it.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-3 rounded-xl border border-ink-200 p-3">
          <input type="checkbox" checked={canceled} onChange={(e) => setCanceled(e.target.checked)} className="mt-0.5 size-4 accent-brand-600" />
          <span>
            <span className="block text-sm font-semibold text-ink-900">Canceled</span>
            <span className="block text-xs text-ink-500">The clinic keeps its service until paid-until. Recording a payment undoes this.</span>
          </span>
        </label>
        <FormField label="Note" hint="For you: a discount agreed, who pays, how">
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </FormField>
      </form>
    </Modal>
  );
}
