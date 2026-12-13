"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/console/PageHeader";
import { Section } from "@/components/console/Section";
import { StatStrip } from "@/components/console/StatStrip";
import { DataTable, type Column } from "@/components/console/DataTable";
import { ActivityBars } from "@/components/console/ActivityBars";
import { ActiveBadge } from "@/components/console/StatusBadge";
import { ErrorNote } from "@/components/console/ErrorNote";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { useApi } from "@/lib/useApi";
import { formatMoney, formatMoneyByCurrency, formatNumber, timeAgo } from "@/lib/format";
import type { OrganizationSummary, PlatformOverview } from "@/lib/types";

export default function DashboardPage() {
  const router = useRouter();
  const overview = useApi<PlatformOverview>("/dashboard");
  const clinics = useApi<OrganizationSummary[]>("/organizations");

  const byCurrency = overview.data?.revenue_by_currency ?? [];
  const thisMonth = formatMoneyByCurrency(byCurrency.map((r) => ({ currency: r.currency, amount: r.this_month })));
  const allTime = formatMoneyByCurrency(byCurrency.map((r) => ({ currency: r.currency, amount: r.all_time })));
  // The monthly series sums every clinic's payments, so it is only a money
  // figure when the platform bills in a single currency.
  const oneCurrency = byCurrency.length <= 1 ? (byCurrency[0]?.currency ?? "USD") : null;

  const recent = [...(clinics.data ?? [])]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 6);

  const columns: Column<OrganizationSummary>[] = [
    { key: "name", header: "Clinic", render: (o) => <ClinicCell org={o} /> },
    { key: "status", header: "Status", render: (o) => <ActiveBadge active={o.is_active} /> },
    { key: "branches", header: "Branches", align: "end", render: (o) => formatNumber(o.branches) },
    { key: "patients", header: "Patients", align: "end", render: (o) => formatNumber(o.patients) },
    { key: "revenue", header: "Collected", align: "end", render: (o) => formatMoney(o.revenue_collected, o.currency) },
    { key: "activity", header: "Last activity", align: "end", render: (o) => <span className="text-ink-500">{timeAgo(o.last_activity_at)}</span> },
  ];

  const data = overview.data;
  const suspended = data ? data.organizations.total - data.organizations.active : 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        actions={
          <Link href="/organizations/new">
            <Button>
              <Plus /> Onboard clinic
            </Button>
          </Link>
        }
      />

      <main className="flex-1 space-y-8 p-4 sm:p-6 lg:p-8">
        {overview.error && <ErrorNote message={overview.error} />}
        {overview.loading && !data && <LoadingSpinner label="Loading platform figures" />}

        {data && (
          <>
            <StatStrip
              items={[
                {
                  label: "Active clinics",
                  value: formatNumber(data.organizations.active),
                  hint: `${formatNumber(suspended)} suspended · ${formatNumber(data.organizations.new_this_month)} new this month`,
                },
                {
                  label: "Patients",
                  value: formatNumber(data.patients),
                  hint: `${formatNumber(data.staff)} staff · ${formatNumber(data.branches)} branches`,
                },
                { label: "Appointments this month", value: formatNumber(data.appointments_this_month) },
                { label: "Collected this month", value: thisMonth, hint: `${allTime} all time` },
              ]}
            />

            <Section title="Last six months" description="All clinics together.">
              <ActivityBars
                months={data.monthly.map((m) => m.month)}
                series={[
                  { label: "Appointments", values: data.monthly.map((m) => m.appointments) },
                  ...(oneCurrency
                    ? [{ label: "Collected", values: data.monthly.map((m) => m.collected), format: (n: number) => formatMoney(n, oneCurrency) }]
                    : []),
                  { label: "New clinics", values: data.monthly.map((m) => m.new_organizations) },
                ]}
              />
            </Section>
          </>
        )}

        <Section
          title="Recently onboarded"
          divider={false}
          action={
            <Link href="/organizations" className="text-[13px] font-medium text-brand-700 hover:underline">
              All clinics
            </Link>
          }
        >
          {clinics.error ? (
            // Not "no clinics yet": the list could not be loaded at all.
            <ErrorNote message={clinics.error} />
          ) : (
            <Card>
              {clinics.loading && !clinics.data ? (
                <SkeletonRows rows={4} />
              ) : (
                <DataTable
                  columns={columns}
                  rows={recent}
                  rowKey={(o) => o.id}
                  onRowClick={(o) => router.push(`/organizations/${o.id}`)}
                  empty={
                    <EmptyState
                      title="No clinics yet."
                      action={
                        <Link href="/organizations/new">
                          <Button variant="outline">Onboard clinic</Button>
                        </Link>
                      }
                    />
                  }
                />
              )}
            </Card>
          )}
        </Section>
      </main>
    </>
  );
}

function ClinicCell({ org }: { org: OrganizationSummary }) {
  return (
    <span className="block min-w-0">
      <span className="block truncate font-medium text-ink-900">{org.name}</span>
      <span className="block truncate text-xs text-ink-500">{org.slug}</span>
    </span>
  );
}
