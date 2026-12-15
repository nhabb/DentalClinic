"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Search } from "lucide-react";
import { DataTable, type Column } from "@/components/console/DataTable";
import { Section } from "@/components/console/Section";
import { ErrorNote } from "@/components/console/ErrorNote";
import { InviteLinkCard } from "@/components/console/InviteLinkCard";
import { RoleBadge } from "@/components/console/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/input";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { ApiError, post } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import type { Account, Invite, OrganizationDetail, Paged, PasswordResetResult, Role } from "@/lib/types";
import { AccountModal } from "./AccountModal";
import { AddStaffModal } from "./AddStaffModal";

type Kind = "staff" | "patients";

/** Every account of one clinic: list, edit, disable, add staff, send a password link. */
export function AccountsTab({ org, onChanged }: { org: OrganizationDetail; onChanged: () => void }) {
  const [kind, setKind] = useState<Kind>("staff");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Account | null>(null);
  const [adding, setAdding] = useState(false);
  const [invite, setInvite] = useState<{ invite: Invite; recipient: string; emailed: boolean } | null>(null);

  const query = new URLSearchParams({ kind, page: String(page), limit: "25", ...(search.trim() ? { search: search.trim() } : {}) });
  const accounts = useApi<Paged<Account>>(`/organizations/${org.id}/accounts?${query}`);
  const roles = useApi<Role[]>(`/organizations/${org.id}/roles`);

  const reload = () => {
    void accounts.reload();
    onChanged();
  };

  const sendReset = async (a: Account) => {
    try {
      const result = await post<PasswordResetResult>(`/organizations/${org.id}/accounts/${a.id}/password-reset`);
      setInvite({ invite: result.invite, recipient: `${a.first_name} ${a.last_name}`, emailed: result.emailed });
      toast.success(result.emailed ? `Password link emailed to ${a.email}` : "Password link issued; the email could not be sent, copy it below");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Request failed");
    }
  };

  /** Wrong passwords locked the account; admins of the clinic can only be unlocked here. */
  const unlock = async (a: Account) => {
    try {
      await post(`/organizations/${org.id}/accounts/${a.id}/unlock-login`);
      toast.success(`${a.first_name} ${a.last_name} can sign in again`);
      reload();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Request failed");
    }
  };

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
    { key: "role", header: "Role", render: (a) => <RoleBadge role={a.role} /> },
    ...(kind === "staff"
      ? [
          {
            key: "branch",
            header: "Branch",
            render: (a: Account) => (
              <span className="text-ink-700">
                {a.branch?.name ?? "All branches"}
                {a.restrict_to_branch && <span className="ms-1 text-xs text-ink-500">(restricted)</span>}
              </span>
            ),
          } satisfies Column<Account>,
        ]
      : []),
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
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      align: "end",
      render: (a) => (
        <span className="flex justify-end gap-1">
          {a.login_blocked_at && (
            <Button variant="outline" size="sm" onClick={() => unlock(a)}>
              Unlock
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setEditing(a)}>
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={() => sendReset(a)} title="Email them a link to choose a new password">
            Reset password
          </Button>
        </span>
      ),
    },
  ];

  const rows = accounts.data?.data ?? [];
  const meta = accounts.data?.meta;

  return (
    <div className="space-y-6">
      {invite && <InviteLinkCard invite={invite.invite} recipient={invite.recipient} emailed={invite.emailed} />}
      <Section
        title="Accounts"
        description="Everyone who can sign in to this clinic."
        divider={false}
        action={
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus /> Add staff
          </Button>
        }
      >
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            label="Account kind"
            variant="pill"
            value={kind}
            onChange={(k) => {
              setKind(k);
              setPage(1);
            }}
            items={[
              { id: "staff", label: "Staff" },
              { id: "patients", label: "Patients" },
            ]}
          />
          <label className="relative block w-full sm:w-72">
            <span className="sr-only">Search accounts</span>
            <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
            <Input
              placeholder="Search name, email or phone"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="ps-9"
            />
          </label>
        </div>
        {accounts.error ? (
          <ErrorNote message={accounts.error} />
        ) : (
          <Card>
            {accounts.loading && !accounts.data ? (
              <SkeletonRows rows={4} />
            ) : (
              <DataTable
                columns={columns}
                rows={rows}
                rowKey={(a) => a.id}
                empty={
                  <EmptyState
                    title={search ? "No account matches this search." : kind === "staff" ? "No staff yet." : "No patients yet."}
                    action={
                      !search && kind === "staff" ? (
                        <Button variant="outline" onClick={() => setAdding(true)}>
                          Add staff
                        </Button>
                      ) : undefined
                    }
                  />
                }
              />
            )}
            {meta && meta.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-ink-200 px-4 py-2.5 text-[13px] text-ink-500">
                <span className="tabular-nums">
                  Page {meta.page} of {meta.totalPages} · {meta.total} accounts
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
      </Section>

      <AccountModal
        account={editing}
        roles={roles.data ?? []}
        branches={org.branches}
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        onSaved={reload}
      />
      <AddStaffModal
        organizationId={org.id}
        roles={roles.data ?? []}
        isOpen={adding}
        onClose={() => setAdding(false)}
        onCreated={(result) => {
          setInvite(result);
          reload();
        }}
      />
    </div>
  );
}
