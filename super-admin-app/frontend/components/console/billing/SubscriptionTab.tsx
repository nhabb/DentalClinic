"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { DataTable, type Column } from "@/components/console/DataTable";
import { ErrorNote } from "@/components/console/ErrorNote";
import { Section } from "@/components/console/Section";
import { useApi } from "@/lib/useApi";
import { formatDate, formatMoney } from "@/lib/format";
import { METHOD_LABEL, accessLabel, intervalLabel, type ClinicSubscription, type Plan, type SubscriptionPayment } from "@/lib/billing";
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
  if (!sub.data) return <LoadingSpinner label="Loading subscription" />;
  const s = sub.data;

  const columns: Column<SubscriptionPayment>[] = [
    { key: "paid_at", header: "Received", render: (p) => <span className="whitespace-nowrap">{formatDate(p.paid_at)}</span> },
    { key: "amount", header: "Amount", align: "end", render: (p) => <span className="font-medium text-ink-900">{formatMoney(p.amount, p.currency)}</span> },
    { key: "method", header: "Paid by", render: (p) => METHOD_LABEL[p.method] },
    { key: "covers", header: "Covers", render: (p) => <span className="whitespace-nowrap">{`${formatDate(p.period_start)} – ${formatDate(p.period_end)}`}</span> },
    { key: "reference", header: "Reference", render: (p) => p.reference ?? <span className="text-ink-400">—</span> },
    { key: "by", header: "Recorded by", render: (p) => p.recorded_by ?? <span className="text-ink-400">—</span> },
  ];

  return (
    <div className="space-y-8">
      <Section
        title="Subscription"
        description="What this clinic pays Basmaflow."
        action={
          <>
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              Edit
            </Button>
            <Button size="sm" onClick={() => setRecording(true)}>
              Record payment
            </Button>
          </>
        }
      >
        <dl className="grid gap-5 sm:grid-cols-3">
          <div>
            <dt className="text-[13px] text-ink-500">Status</dt>
            <dd className="mt-1">
              <SubscriptionBadge state={s} />
            </dd>
          </div>
          <div>
            <dt className="text-[13px] text-ink-500">Plan</dt>
            <dd className="mt-1 text-sm text-ink-900">
              {s.plan ? (
                <>
                  <span className="font-medium">{s.plan.name}</span>
                  <span className="block text-ink-500">
                    {formatMoney(s.plan.price, s.plan.currency)} {intervalLabel(s.plan)}
                  </span>
                </>
              ) : (
                <span className="text-ink-500">No plan</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-[13px] text-ink-500">Paid until</dt>
            <dd className="mt-1 text-sm font-medium tabular-nums text-ink-900">
              {s.status === "free" ? "Not charged" : s.paid_until ? formatDate(s.paid_until) : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-[13px] text-ink-500">Access</dt>
            <dd className={`mt-1 text-sm font-medium ${s.access.mode === "frozen" ? "text-brick-700" : "text-ink-900"}`}>
              {accessLabel(s.access)}
              {s.access.freezes_on && s.access.mode !== "frozen" && (
                <span className="block text-xs font-normal text-ink-500">Freezes on {formatDate(s.access.freezes_on)} if unpaid</span>
              )}
            </dd>
          </div>
          {(
            [
              ["Patients", s.usage.patients, s.access.max_patients],
              ["Staff accounts", s.usage.staff, s.access.max_staff],
              ["Branches", s.usage.branches, s.access.max_branches],
            ] as const
          ).map(([label, used, limit]) => (
            <div key={label}>
              <dt className="text-[13px] text-ink-500">{label}</dt>
              <dd className={`mt-1 text-sm tabular-nums ${limit !== null && used >= limit ? "font-medium text-brick-700" : "text-ink-900"}`}>
                {limit === null ? `${used.toLocaleString("en-US")}, no limit` : `${used.toLocaleString("en-US")} of ${limit.toLocaleString("en-US")}`}
              </dd>
            </div>
          ))}
        </dl>
        {s.note && (
          <p className="mt-5 text-sm text-ink-700">
            <span className="text-ink-500">Note: </span>
            {s.note}
          </p>
        )}
      </Section>

      <Section title="Payments" description="Newest first." divider={false}>
        <Card>
          <DataTable
            columns={columns}
            rows={s.payments}
            rowKey={(p) => p.id}
            empty={
              <EmptyState
                title="No payments recorded yet."
                action={
                  <Button variant="outline" onClick={() => setRecording(true)}>
                    Record payment
                  </Button>
                }
              />
            }
          />
        </Card>
      </Section>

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
