"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FaCreditCard, FaExclamationTriangle, FaGift, FaHospital, FaPlus, FaTags } from "react-icons/fa";
import { PageHeader } from "@/components/console/PageHeader";
import { DataTable, type Column } from "@/components/console/DataTable";
import { ErrorNote } from "@/components/console/ErrorNote";
import { SubscriptionBadge } from "@/components/console/billing/SubscriptionBadge";
import { PlanModal } from "@/components/console/billing/PlanModal";
import { StatsCard } from "@/components/ui/StatsCard";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { useApi } from "@/lib/useApi";
import { ApiError, patch } from "@/lib/api";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { intervalLabel, type Plan, type SubscriptionRow } from "@/lib/billing";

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
          <span className="block font-semibold text-ink-900">{p.name}</span>
          {p.description && <span className="block truncate text-xs text-ink-400">{p.description}</span>}
        </span>
      ),
    },
    { key: "price", header: "Price", render: (p) => `${formatMoney(p.price, p.currency)} ${intervalLabel(p)}` },
    { key: "offered", header: "On the price list", render: (p) => (p.is_active ? <Badge tone="leaf">Offered</Badge> : <Badge tone="neutral">Hidden</Badge>) },
    {
      key: "actions",
      header: "",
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
          <span className="block truncate font-semibold text-ink-900">{r.organization.name}</span>
          <span className="block truncate text-xs text-ink-400">{r.organization.slug}</span>
        </span>
      ),
    },
    { key: "status", header: "Status", render: (r) => <SubscriptionBadge state={r} /> },
    { key: "plan", header: "Plan", render: (r) => r.plan?.name ?? <span className="text-ink-400">—</span> },
    { key: "paid_until", header: "Paid until", render: (r) => (r.paid_until ? formatDate(r.paid_until) : "—") },
    {
      key: "last",
      header: "Last payment",
      render: (r) => (r.last_payment ? `${formatMoney(r.last_payment.amount, r.last_payment.currency)} · ${formatDate(r.last_payment.paid_at)}` : "—"),
    },
  ];

  return (
    <>
      <PageHeader
        title="Billing"
        subtitle="Basmaflow's plans and what each clinic pays. Record transfers, Whish, OMT and cash payments from a clinic's Subscription tab."
      />

      <main className="flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
        {(plans.error || subscriptions.error) && <ErrorNote message={plans.error ?? subscriptions.error ?? ""} />}

        {subscriptions.data && (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatsCard icon={FaExclamationTriangle} tone="brick" value={formatNumber(count("overdue"))} label="Overdue" hint="paid-until has passed" />
            <StatsCard icon={FaCreditCard} tone="honey" value={formatNumber(count("due_soon"))} label="Due within 7 days" />
            <StatsCard
              icon={FaGift}
              tone="brand"
              value={formatNumber(count("trial"))}
              label="On a free trial"
              hint={`${formatNumber(count("trial_ended"))} trials ended without paying`}
            />
            <StatsCard
              icon={FaHospital}
              tone="leaf"
              value={formatNumber(count("active"))}
              label="Paid up"
              hint={count("free") ? `${formatNumber(count("free"))} free clinic${count("free") === 1 ? "" : "s"} besides` : undefined}
            />
          </section>
        )}

        <Card>
          <CardHeader
            title="Plans"
            subtitle="Offered plans appear on basmaflow.com and in each clinic's Subscription page."
            icon={<FaTags />}
            action={
              <Button size="sm" onClick={() => setEditing("new")}>
                <FaPlus /> Add plan
              </Button>
            }
          />
          {plans.loading && !plans.data ? (
            <LoadingSpinner />
          ) : (
            <DataTable
              columns={planColumns}
              rows={plans.data ?? []}
              rowKey={(p) => p.id}
              empty={
                <EmptyState
                  icon={FaTags}
                  title="No plans yet"
                  description="Add your first plan, e.g. Monthly or Yearly, with its price."
                  action={<Button onClick={() => setEditing("new")}>Add plan</Button>}
                />
              }
            />
          )}
        </Card>

        <Card>
          <CardHeader title="Clinics" subtitle="Overdue first, then trials that ended, then due soon. Open a clinic to record a payment." icon={<FaHospital />} />
          {subscriptions.loading && !subscriptions.data ? (
            <LoadingSpinner />
          ) : (
            <DataTable
              columns={clinicColumns}
              rows={rows}
              rowKey={(r) => r.organization.id}
              onRowClick={(r) => router.push(`/organizations/${r.organization.id}?tab=subscription`)}
              empty={<EmptyState icon={FaHospital} title="No clinics yet" />}
            />
          )}
        </Card>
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
