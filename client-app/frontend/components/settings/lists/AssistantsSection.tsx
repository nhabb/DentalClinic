"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FaChevronRight, FaPlus } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/Badge";
import { errorText } from "@/lib/api/request";
import {
  createStaff,
  fetchRoles,
  fetchStaff,
  type Role,
  type StaffCreated,
  type StaffInput,
  type StaffMember,
} from "@/lib/api/roles";
import { AddStaffModal } from "@/app/admin/roles/components/AddStaffModal";

/** The built-in role assistants hold (the API's ASSISTANT_ROLE_KEY). */
const ASSISTANT = "assistant";

/**
 * The clinic's assistants: staff accounts with the assistant role, so they
 * sign in with their own permissions and can be picked under "who did this
 * work" on the chart. Adding one sends the same set-password invite as any
 * staff account; deactivating or changing a role stays on Roles & access.
 */
export function AssistantsSection({ canRead, canCreate }: { canRead: boolean; canCreate: boolean }) {
  const [staff, setStaff] = useState<StaffMember[] | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [people, roles] = await Promise.all([fetchStaff(), fetchRoles()]);
      setStaff(people.filter((p) => p.role === ASSISTANT));
      setRole(roles.find((r) => r.key === ASSISTANT) ?? null);
    } catch (err) {
      toast.error(errorText(err, "Could not load the assistants."));
      setStaff([]);
    }
  }, []);

  useEffect(() => {
    if (canRead) void load();
  }, [canRead, load]);

  const add = async (input: StaffInput): Promise<StaffCreated | null> => {
    setSaving(true);
    try {
      const created = await createStaff({ ...input, role: ASSISTANT });
      await load();
      return created;
    } catch (err) {
      toast.error(errorText(err, "Could not add the assistant."));
      return null;
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-lg border border-ink-200 bg-card">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 px-5 py-4">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-900">Assistants</h3>
          <p className="mt-0.5 text-sm text-ink-500">
            Staff accounts with the Assistant role. They sign in with their own password, see the day, the patients and
            their chart (no money), and can be picked under &ldquo;who did this work&rdquo;.
          </p>
        </div>
        {canCreate && role && (
          <Button size="sm" onClick={() => setAdding(true)}>
            <FaPlus className="me-1.5 text-[10px]" /> Add assistant
          </Button>
        )}
      </header>

      {!canRead ? (
        <p className="px-5 py-4 text-sm text-ink-500">Your role cannot see the staff list.</p>
      ) : staff === null ? (
        <p className="px-5 py-4 text-sm text-ink-500">Loading…</p>
      ) : staff.length === 0 ? (
        <p className="px-5 py-4 text-sm text-ink-500">No assistants yet.</p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {staff.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2.5">
              <span className="min-w-[200px] flex-1 text-sm">
                <span className="font-medium text-ink-900">
                  {[p.first_name, p.last_name].filter(Boolean).join(" ")}
                </span>
                <span className="block text-xs text-ink-500">{p.email}</span>
              </span>
              {!p.is_active && <Badge tone="neutral">Inactive</Badge>}
            </li>
          ))}
        </ul>
      )}

      {canRead && (
        <Link
          href="/admin/roles"
          className="group flex items-center gap-2 border-t border-ink-100 px-5 py-2.5 text-xs font-medium text-brand-700"
        >
          What assistants may do, deactivating one, and every other staff account: Roles &amp; access
          <FaChevronRight className="size-2.5 rtl:rotate-180" />
        </Link>
      )}

      <AddStaffModal
        isOpen={adding}
        roles={role ? [role] : []}
        saving={saving}
        onClose={() => setAdding(false)}
        onSubmit={add}
      />
    </section>
  );
}
