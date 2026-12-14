"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/console/PageHeader";
import { Section } from "@/components/console/Section";
import { StatStrip } from "@/components/console/StatStrip";
import { DataTable, type Column } from "@/components/console/DataTable";
import { ErrorNote } from "@/components/console/ErrorNote";
import { SubscriptionBadge } from "@/components/console/billing/SubscriptionBadge";
import { PlanModal } from "@/components/console/billing/PlanModal";
import { PlanCoverage } from "@/components/console/billing/PlanCoverage";
import { SignupsSwitch } from "@/components/console/billing/SignupsSwitch";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { useApi } from "@/lib/useApi";
import { ApiError, patch } from "@/lib/api";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { intervalLabel, limitsLine, PLAN_FEATURES, type Plan, type SubscriptionRow } from "@/lib/billing";

/** Basmaflow's plans and what every clinic pays, the ones to chase first. */
export default function BillingPage() {
  const router = useRouter();
  const plans = useApi<Plan[]>("/plans");
  const subscriptions = useApi<SubscriptionRow[]>("/billing/subscriptions");
  const [editing, setEditing] = useState<Plan | "new" | null>(null);

  const rows = subscriptions.data ?? [];
  const count = (status: SubscriptionRow["status"]) => rows.filter((r) => r.status === status).length;

  const toggleOffered = async (plan: Plan) => {
    try {
      await patch(`/plans/${plan.id}`, { is_active: !plan.is_active });
      toast.success(plan.is_active ? `${plan.name} is no longer offered` : `${plan.name} is offered again`);
      plans.reload();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Request failed");
    }
  };

  const planColumns: Column<Plan>[] = [
    {
      key: "name",
      header: "Plan",
      render: (p) => (
        <span className="block min-w-0">
          <span className="block font-medium text-ink-900">{p.name}</span>
          {p.description && <span className="block truncate text-xs text-ink-500">{p.description}</span>}
        </span>
      ),
    },
    {
      key: "price",
      header: "Price",
      render: (p) => (
        <span className="block whitespace-nowrap">
          {formatMoney(p.price, p.currency)} {intervalLabel(p)}
          {p.yearly_price !== null && (
            <span className="block text-xs text-ink-500">{formatMoney(p.yearly_price, p.currency)} per year</span>
          )}
        </span>
      ),
    },
    {
      key: "includes",
      header: "Includes",
      render: (p) => (
        <span className="block min-w-0 text-xs leading-relaxed text-ink-600">
          <span className="block text-ink-800">{limitsLine(p)}</span>
          {PLAN_FEATURES.filter((f) => p.features.includes(f.key))
            .map((f) => f.label)
            .join(", ") || "The core only"}
        </span>
      ),
    },
    {
      key: "offered",
      header: "Price list",
      render: (p) => (p.is_active ? <Badge tone="leaf">Offered</Badge> : <span className="text-ink-500">Hidden</span>),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      align: "end",
      render: (p) => (
        <span className="inline-flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => setEditing(p)}>
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={() => toggleOffered(p)}>
            {p.is_active ? "Hide" : "Offer"}
          </Button>
        </span>
      ),
    },
  ];

  const clinicColumns: Column<SubscriptionRow>[] = [
    {
      key: "clinic",
      header: "Clinic",
      render: (r) => (
        <span className="block min-w-0">
          <span className="block truncate font-medium text-ink-900">{r.organization.name}</span>
          <span className="block truncate text-xs text-ink-500">{r.organization.slug}</span>
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <SubscriptionBadge state={r} />
          {r.access.mode === "frozen" && <Badge tone="brick">{r.access.frozen_since ? `Frozen since ${formatDate(r.access.frozen_since)}` : "Frozen"}</Badge>}
        </span>
      ),
    },
    { key: "plan", header: "Plan", render: (r) => r.plan?.name ?? <span className="text-ink-400">—</span> },
    { key: "paid_until", header: "Paid until", render: (r) => (r.paid_until ? formatDate(r.paid_until) : "—") },
    {
      key: "last",
      header: "Last payment",
      render: (r) => (r.last_payment ? `${formatMoney(r.last_payment.amount, r.last_payment.currency)} · ${formatDate(r.last_payment.paid_at)}` : "—"),
    },
  ];

  const overdue = count("overdue");
  const dueSoon = count("due_soon");
  const trialsEnded = count("trial_ended");
  const free = count("free");

  return (
    <>
      <PageHeader title="Billing" subtitle="Basmaflow's plans and what each clinic pays." />

      <main className="flex-1 space-y-8 p-4 sm:p-6 lg:p-8">
        {subscriptions.data && (
          <StatStrip
            items={[
              { label: "Overdue", value: formatNumber(overdue), status: overdue > 0 ? "brick" : undefined },
              { label: "Due within 7 days", value: formatNumber(dueSoon), status: dueSoon > 0 ? "honey" : undefined },
              {
                label: "On a free trial",
                value: formatNumber(count("trial")),
                hint: trialsEnded ? `${formatNumber(trialsEnded)} ended without paying` : undefined,
              },
              {
                label: "Paid up",
                value: formatNumber(count("active")),
                hint: free ? `${formatNumber(free)} free clinic${free === 1 ? "" : "s"} besides` : undefined,
              },
            ]}
          />
        )}

        <Section title="Free-trial sign-ups" description="Whether clinics can start by themselves on basmaflow.com." divider={false}>
          <SignupsSwitch />
        </Section>

        <Section
          title="Plans"
          description="Offered plans show on basmaflow.com and on each clinic's Subscription page."
          divider={false}
          action={
            <Button size="sm" variant="outline" onClick={() => setEditing("new")}>
              <Plus /> Add plan
            </Button>
          }
        >
          {plans.error ? (
            <ErrorNote message={plans.error} />
          ) : (
            <Card>
              {plans.loading && !plans.data ? (
                <SkeletonRows rows={2} />
              ) : (
                <DataTable
                  columns={planColumns}
                  rows={plans.data ?? []}
                  rowKey={(p) => p.id}
                  empty={
                    <EmptyState
                      title="No plans yet."
                      action={
                        <Button variant="outline" onClick={() => setEditing("new")}>
                          Add plan
                        </Button>
                      }
                    />
                  }
                />
              )}
            </Card>
          )}
        </Section>

        <Section
          title="What each plan unlocks"
          description="Every feature with the API routes and the clinic app's screens and buttons it covers."
          divider={false}
        >
          <PlanCoverage plans={plans.data ?? []} />
        </Section>

        <Section
          title="Clinics"
          description="Overdue first, then trials that ended, then due soon. Open a clinic to record a payment."
          divider={false}
        >
          {subscriptions.error ? (
            <ErrorNote message={subscriptions.error} />
          ) : (
            <Card>
              {subscriptions.loading && !subscriptions.data ? (
                <SkeletonRows rows={4} />
              ) : (
                <DataTable
                  columns={clinicColumns}
                  rows={rows}
                  rowKey={(r) => r.organization.id}
                  onRowClick={(r) => router.push(`/organizations/${r.organization.id}?tab=subscription`)}
                  empty={<EmptyState title="No clinics yet." />}
                />
              )}
            </Card>
          )}
        </Section>
      </main>

      <PlanModal
        plan={editing === "new" ? null : editing}
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        onSaved={() => {
          plans.reload();
          subscriptions.reload();
        }}
      />
    </>
  );
}
