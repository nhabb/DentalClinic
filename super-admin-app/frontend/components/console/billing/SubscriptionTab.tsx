"use client";

import { useState } from "react";
import { FaCreditCard, FaPen, FaPlus, FaReceipt } from "react-icons/fa";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { DataTable, type Column } from "@/components/console/DataTable";
import { ErrorNote } from "@/components/console/ErrorNote";
import { useApi } from "@/lib/useApi";
import { formatDate, formatMoney } from "@/lib/format";
import { METHOD_LABEL, intervalLabel, type ClinicSubscription, type Plan, type SubscriptionPayment } from "@/lib/billing";
import { SubscriptionBadge } from "./SubscriptionBadge";
import { RecordPaymentModal } from "./RecordPaymentModal";
import { EditSubscriptionModal } from "./EditSubscriptionModal";

/** One clinic's Basmaflow subscription: plan, paid-until, payments, and the two acts. */
export function SubscriptionTab({ org }: { org: { id: string; name: string } }) {
  const sub = useApi<ClinicSubscription>(`/organizations/${org.id}/subscription`);
  const plans = useApi<Plan[]>("/plans");
  const [recording, setRecording] = useState(false);
  const [editing, setEditing] = useState(false);

  if (sub.error) return <ErrorNote message={sub.error} />;
  if (!sub.data) return <LoadingSpinner />;
  const s = sub.data;

  const columns: Column<SubscriptionPayment>[] = [
    { key: "paid_at", header: "Received", render: (p) => formatDate(p.paid_at) },
    { key: "amount", header: "Amount", render: (p) => <span className="font-semibold text-ink-900">{formatMoney(p.amount, p.currency)}</span> },
    { key: "method", header: "Paid by", render: (p) => METHOD_LABEL[p.method] },
    { key: "covers", header: "Covers", render: (p) => `${formatDate(p.period_start)} – ${formatDate(p.period_end)}` },
    { key: "reference", header: "Reference", render: (p) => p.reference ?? "—" },
    { key: "by", header: "Recorded by", render: (p) => p.recorded_by ?? "—" },
  ];

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader
          title="Subscription"
          subtitle="What this clinic pays Basmaflow."
          icon={<FaCreditCard />}
          action={
            <span className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
                <FaPen /> Edit
              </Button>
              <Button size="sm" onClick={() => setRecording(true)}>
                <FaPlus /> Record payment
              </Button>
            </span>
          }
        />
        <CardBody>
          <dl className="grid gap-6 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-400">Status</dt>
              <dd className="mt-2">
                <SubscriptionBadge state={s} />
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-400">Plan</dt>
              <dd className="mt-2 text-sm text-ink-900">
                {s.plan ? (
                  <>
                    <span className="font-semibold">{s.plan.name}</span>
                    <span className="block text-ink-500">
                      {formatMoney(s.plan.price, s.plan.currency)} {intervalLabel(s.plan)}
                    </span>
                  </>
                ) : (
                  <span className="text-ink-400">No plan</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-400">Paid until</dt>
              <dd className="mt-2 text-sm font-semibold text-ink-900">
                {s.status === "free" ? "Not charged" : s.paid_until ? formatDate(s.paid_until) : "—"}
              </dd>
            </div>
          </dl>
          {s.note && <p className="mt-5 rounded-xl bg-ink-50 px-4 py-3 text-sm text-ink-600">{s.note}</p>}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Payments" subtitle="Every payment recorded for this clinic, newest first." icon={<FaReceipt />} />
        <DataTable
          columns={columns}
          rows={s.payments}
          rowKey={(p) => p.id}
          empty={
            <EmptyState
              icon={FaReceipt}
              title="No payments yet"
              description="Record a payment when this clinic pays by transfer, Whish, OMT or cash."
              action={<Button onClick={() => setRecording(true)}>Record payment</Button>}
            />
          }
        />
      </Card>

      <RecordPaymentModal
        organizationId={org.id}
        clinicName={org.name}
        subscription={s}
        plans={plans.data ?? []}
        isOpen={recording}
        onClose={() => setRecording(false)}
        onSaved={sub.reload}
      />
      <EditSubscriptionModal
        organizationId={org.id}
        subscription={s}
        plans={plans.data ?? []}
        isOpen={editing}
        onClose={() => setEditing(false)}
        onSaved={sub.reload}
      />
    </div>
  );
}
