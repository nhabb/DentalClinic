"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/console/PageHeader";
import { DataTable, type Column } from "@/components/console/DataTable";
import { ErrorNote } from "@/components/console/ErrorNote";
import { RoleBadge } from "@/components/console/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/FormField";
import { Input } from "@/components/ui/input";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { useApi } from "@/lib/useApi";
import { cn } from "@/lib/utils";
import type { Account, OrganizationSummary, Paged } from "@/lib/types";

/** Every account of every clinic; open one to manage it on its clinic page. */
export default function AccountsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [kind, setKind] = useState<"staff" | "patients" | "all">("staff");
  const [active, setActive] = useState<"" | "true" | "false">("");
  const [page, setPage] = useState(1);

  const query = new URLSearchParams({
    kind,
    page: String(page),
    limit: "50",
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(organizationId ? { organization_id: organizationId } : {}),
    ...(active ? { active } : {}),
  });
  const accounts = useApi<Paged<Account>>(`/accounts?${query}`);
  const clinics = useApi<OrganizationSummary[]>("/organizations");

  const columns: Column<Account>[] = [
    {
      key: "name",
      header: "Name",
      render: (a) => (
        <span className="block min-w-0">
          <span className="block truncate font-medium text-ink-900">
            {a.first_name} {a.last_name}
          </span>
          <span className="block truncate text-xs text-ink-500">{a.email ?? a.phone ?? "No contact"}</span>
        </span>
      ),
    },
    { key: "clinic", header: "Clinic", render: (a) => <span className="text-ink-700">{a.organization.name}</span> },
    { key: "role", header: "Role", render: (a) => <RoleBadge role={a.role} /> },
    {
      key: "status",
      header: "Status",
      render: (a) =>
        !a.is_active ? (
          <Badge tone="brick" dot>Disabled</Badge>
        ) : a.login_blocked_at ? (
          <Badge tone="brick" dot>Sign-in locked</Badge>
        ) : a.must_set_password ? (
          <Badge tone="honey" dot>Awaiting password</Badge>
        ) : (
          <Badge tone="leaf" dot>Active</Badge>
        ),
    },
  ];

  const rows = accounts.data?.data ?? [];
  const meta = accounts.data?.meta;
  const resetPage = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };
  const select = cn(inputClass, "lg:w-auto");

  return (
    <>
      <PageHeader
        title="Accounts"
        subtitle={meta ? `${meta.total.toLocaleString("en")} account${meta.total === 1 ? "" : "s"}` : undefined}
      />
      <main className="flex-1 space-y-4 p-4 sm:p-6 lg:p-8">
        {/* One row of filters from a laptop up; stacked on a phone. */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:items-center">
          <label className="relative block sm:col-span-2 lg:w-72 lg:flex-none">
            <span className="sr-only">Search accounts</span>
            <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
            <Input
              placeholder="Search name, email or phone"
              value={search}
              onChange={(e) => resetPage(setSearch)(e.target.value)}
              className="ps-9"
            />
          </label>
          <select
            aria-label="Clinic"
            value={organizationId}
            onChange={(e) => resetPage(setOrganizationId)(e.target.value)}
            className={cn(select, "lg:max-w-56")}
          >
            <option value="">All clinics</option>
            {(clinics.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select aria-label="Kind" value={kind} onChange={(e) => resetPage(setKind)(e.target.value as typeof kind)} className={select}>
            <option value="staff">Staff</option>
            <option value="patients">Patients</option>
            <option value="all">Staff and patients</option>
          </select>
          <select
            aria-label="Enabled or disabled"
            value={active}
            onChange={(e) => resetPage(setActive)(e.target.value as typeof active)}
            className={cn(select, "sm:col-span-2 lg:col-span-1")}
          >
            <option value="">Enabled and disabled</option>
            <option value="true">Enabled</option>
            <option value="false">Disabled</option>
          </select>
        </div>

        {accounts.error ? (
          <ErrorNote message={accounts.error} />
        ) : (
          <Card>
            {accounts.loading && !accounts.data ? (
              <SkeletonRows rows={6} />
            ) : (
              <DataTable
                columns={columns}
                rows={rows}
                rowKey={(a) => a.id}
                onRowClick={(a) => router.push(`/organizations/${a.organization_id}?tab=accounts`)}
                empty={<EmptyState title="No account matches these filters." />}
              />
            )}
            {meta && meta.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-ink-200 px-4 py-2.5 text-[13px] text-ink-500">
                <span className="tabular-nums">
                  Page {meta.page} of {meta.totalPages}
                </span>
                <span className="flex gap-1">
                  <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                    Previous
                  </Button>
                  <Button variant="ghost" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>
                    Next
                  </Button>
                </span>
              </div>
            )}
          </Card>
        )}
      </main>
    </>
  );
}
