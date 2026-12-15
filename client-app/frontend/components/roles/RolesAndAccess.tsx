"use client";

// Roles & access, a section of Settings (/admin/settings/roles).
//
// The clinic's administrator decides what each role may do on the API. The
// catalog of permissions comes from the backend (it mirrors the endpoints), the
// roles and their permission sets are the clinic's own data. See lib/api/roles.ts
// for the contract.

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { FaShieldAlt } from "react-icons/fa";
import { Plus } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { useTranslation } from "@/lib/i18n";
import {
  assignStaffRole,
  createRole,
  createStaff,
  deleteRole,
  issueSetupLink,
  setStaffActive,
  unlockLogin,
  fetchMe,
  fetchPermissionCatalog,
  fetchRoles,
  fetchStaff,
  updateRole,
  type Me,
  type PermissionGroup,
  type Role,
  type StaffInput,
  type StaffInvite,
  type StaffMember,
} from "@/lib/api/roles";
import { AddStaffModal } from "./AddStaffModal";
import { InviteLinkModal } from "./InviteLinkModal";
import { RoleList } from "./RoleList";
import { PermissionMatrix } from "./PermissionMatrix";
import { RoleFormModal } from "./RoleFormModal";
import { StaffRolesTable } from "./StaffRolesTable";

type Tab = "roles" | "staff";

const errorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function RolesAndAccess() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>("roles");

  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [catalog, setCatalog] = useState<PermissionGroup[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  /** The member about to be switched off, asked to confirm first. */
  const [deactivating, setDeactivating] = useState<StaffMember | null>(null);
  const [form, setForm] = useState<{ open: boolean; role: Role | null }>({ open: false, role: null });
  const [addStaffOpen, setAddStaffOpen] = useState(false);
  const [sentLink, setSentLink] = useState<{ member: StaffMember; invite: StaffInvite } | null>(null);

  const holds = (permission: string) => me?.permissions.includes(permission) ?? false;
  const canCreateRoles = holds("roles:create");
  const canEditRoles = holds("roles:edit");
  const canDeleteRoles = holds("roles:delete");
  const canCreateStaff = holds("staff:create");
  const canAssignStaff = holds("staff:edit");

  const loadAll = useCallback(async () => {
    try {
      const [viewer, groups, roleList, staffList] = await Promise.all([
        fetchMe(),
        fetchPermissionCatalog(),
        fetchRoles(),
        fetchStaff(),
      ]);
      setMe(viewer);
      setCatalog(groups);
      setRoles(roleList);
      setStaff(staffList);
      setSelectedKey((current) => current ?? roleList[0]?.key ?? null);
    } catch (e) {
      setForbidden(true);
      toast.error(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const refreshRoles = async () => setRoles(await fetchRoles());

  const savePermissions = async (permissions: string[]) => {
    if (!selectedKey) return;
    setSaving(true);
    try {
      const updated = await updateRole(selectedKey, { permissions });
      setRoles((list) => list.map((r) => (r.key === updated.key ? updated : r)));
      toast.success(t("roles.saved"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const submitRoleForm = async (values: { key?: string; name: string; description: string }) => {
    setSaving(true);
    try {
      if (form.role) {
        const updated = await updateRole(form.role.key, {
          name: values.name,
          description: values.description,
        });
        setRoles((list) => list.map((r) => (r.key === updated.key ? updated : r)));
      } else {
        const created = await createRole({ ...values, key: values.key!, permissions: [] });
        setRoles((list) => [...list, created]);
        setSelectedKey(created.key);
      }
      setForm({ open: false, role: null });
      toast.success(form.role ? t("roles.saved") : t("roles.created"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const removeRole = async (role: Role) => {
    if (!window.confirm(`${t("roles.deleteConfirm")} "${role.name}"?`)) return;
    try {
      await deleteRole(role.key);
      setRoles((list) => list.filter((r) => r.key !== role.key));
      setSelectedKey(roles.find((r) => r.key !== role.key)?.key ?? null);
      toast.success(t("roles.deleted"));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const assignRole = async (member: StaffMember, roleKey: string) => {
    setBusyUserId(member.id);
    try {
      const updated = await assignStaffRole(member.id, roleKey);
      setStaff((list) => list.map((u) => (u.id === updated.id ? { ...u, role: updated.role } : u)));
      await refreshRoles();
      toast.success(t("roles.roleUpdated"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusyUserId(null);
    }
  };

  /** Creates the account; the modal then shows the set-password link when it could not be emailed. */
  const addStaff = async (input: StaffInput) => {
    setSaving(true);
    try {
      const created = await createStaff(input);
      setStaff((list) => [created.user, ...list]);
      await refreshRoles();
      toast.success(t("roles.staffCreated"));
      return created;
    } catch (e) {
      toast.error(errorMessage(e));
      return null;
    } finally {
      setSaving(false);
    }
  };

  /** A fresh set-password link, for a lost or expired one; shown to copy when it could not be emailed. */
  const sendLink = async (member: StaffMember) => {
    setBusyUserId(member.id);
    try {
      const invite = await issueSetupLink(member.id);
      setSentLink({ member, invite });
      toast.success(t("roles.linkIssued"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusyUserId(null);
    }
  };

  /** Sign-in locked by wrong passwords: the member may try their password again. */
  const unlock = async (member: StaffMember) => {
    setBusyUserId(member.id);
    try {
      await unlockLogin(member.id);
      setStaff((prev) => prev.map((m) => (m.id === member.id ? { ...m, login_blocked_at: null } : m)));
      toast.success(t("roles.unlocked"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusyUserId(null);
    }
  };

  /**
   * Switch an account off or back on. Off, it cannot sign in (its sessions
   * stop within a minute) and everything it did stays, under its name:
   * appointments, Dental Plan work, invoices, payments. On again counts
   * against the plan's staff accounts, and the API sends a set-password
   * link again, shown like Send link's.
   */
  const setActive = async (member: StaffMember, active: boolean) => {
    setBusyUserId(member.id);
    try {
      const updated = await setStaffActive(member.id, active);
      setStaff((prev) => prev.map((m) => (m.id === member.id ? { ...m, is_active: updated.is_active } : m)));
      const name = `${member.first_name} ${member.last_name}`.trim();
      toast.success((active ? t("roles.reactivated") : t("roles.deactivated")).replace("{name}", name));
      if (active && updated.invite) setSentLink({ member, invite: updated.invite });
      else if (active && updated.invite === null) toast.error(t("roles.reactivatedNoLink"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusyUserId(null);
      setDeactivating(null);
    }
  };

  const selectedRole = roles.find((r) => r.key === selectedKey) ?? null;
  const tabs = [
    { id: "roles" as const, label: t("roles.tabRoles") },
    { id: "staff" as const, label: t("roles.tabStaff") },
  ];

  // The section's one action follows the tab: a new role, or a new staff account.
  const action =
    tab === "staff"
      ? canCreateStaff && (
          <Button size="sm" onClick={() => setAddStaffOpen(true)}>
            <Plus aria-hidden className="size-4" /> {t("roles.addStaff")}
          </Button>
        )
      : canCreateRoles && (
          <Button size="sm" onClick={() => setForm({ open: true, role: null })}>
            <Plus aria-hidden className="size-4" /> {t("roles.newRole")}
          </Button>
        );

  return (
    <SettingsSection title={t("roles.title")} description={t("roles.subtitle")} action={action || undefined}>
      {loading ? (
        <LoadingSpinner label={t("common.loading")} />
      ) : forbidden ? (
        <EmptyState icon={FaShieldAlt} title={t("roles.forbiddenTitle")} description={t("roles.forbiddenHint")} />
      ) : (
        <div>
          <Tabs items={tabs} value={tab} onChange={setTab} variant="underline" label={t("roles.title")} className="mb-5" />

          {tab === "roles" && (
            <div role="tabpanel" id="panel-roles" aria-labelledby="tab-roles" className="grid gap-5 lg:grid-cols-[13rem_minmax(0,1fr)]">
              <RoleList roles={roles} selectedKey={selectedKey} onSelect={setSelectedKey} />
              <Card className="min-h-[32rem] min-w-0">
                {selectedRole ? (
                  <PermissionMatrix
                    role={selectedRole}
                    catalog={catalog}
                    canEdit={canEditRoles}
                    canDelete={canDeleteRoles}
                    saving={saving}
                    onSave={savePermissions}
                    onEditDetails={() => setForm({ open: true, role: selectedRole })}
                    onDelete={() => removeRole(selectedRole)}
                  />
                ) : (
                  <EmptyState icon={FaShieldAlt} title={t("roles.noRoles")} />
                )}
              </Card>
            </div>
          )}

          {tab === "staff" && (
            <div role="tabpanel" id="panel-staff" aria-labelledby="tab-staff">
              <Card className="overflow-x-auto">
                <StaffRolesTable
                  staff={staff}
                  roles={roles}
                  canAssign={canAssignStaff}
                  canSendLink={canCreateStaff}
                  selfId={me?.id ?? null}
                  busyUserId={busyUserId}
                  onAssign={assignRole}
                  onSendLink={sendLink}
                  onUnlock={unlock}
                  onSetActive={(member, active) => (active ? void setActive(member, true) : setDeactivating(member))}
                />
              </Card>
            </div>
          )}
        </div>
      )}

      <InviteLinkModal
        isOpen={sentLink !== null}
        title={t("roles.linkIssued")}
        description={sentLink ? `${sentLink.member.first_name} ${sentLink.member.last_name} (${sentLink.member.email})` : ""}
        invite={sentLink?.invite ?? null}
        onClose={() => setSentLink(null)}
      />

      <AddStaffModal
        isOpen={addStaffOpen}
        roles={roles}
        saving={saving}
        onClose={() => setAddStaffOpen(false)}
        onSubmit={addStaff}
      />

      <RoleFormModal
        isOpen={form.open}
        role={form.role}
        saving={saving}
        onClose={() => setForm({ open: false, role: null })}
        onSubmit={submitRoleForm}
      />

      {deactivating && (
        <Modal
          isOpen
          onClose={() => setDeactivating(null)}
          title={t("roles.deactivateTitle").replace(
            "{name}",
            `${deactivating.first_name} ${deactivating.last_name}`.trim(),
          )}
          maxWidth="max-w-md"
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeactivating(null)}>
                {t("common.cancel")}
              </Button>
              <Button
                variant="destructive"
                disabled={busyUserId === deactivating.id}
                onClick={() => void setActive(deactivating, false)}
              >
                {t("roles.deactivate")}
              </Button>
            </div>
          }
        >
          <p className="text-sm text-ink-700">{t("roles.deactivateBody")}</p>
        </Modal>
      )}
    </SettingsSection>
  );
}
