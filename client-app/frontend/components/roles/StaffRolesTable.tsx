"use client";

import { FaUserSlash } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { useTranslation } from "@/lib/i18n";
import { formatDateBeirut } from "@/lib/utils";
import { inputClass } from "@/components/ui/FormField";
import { ADMIN_ROLE_KEY, PATIENT_ROLE_KEY, type Role, type StaffMember } from "@/lib/api/roles";

type Props = {
  staff: StaffMember[];
  roles: Role[];
  /** Whether the viewer holds `staff:edit`; otherwise roles are shown, not changed. */
  canAssign: boolean;
  /** Whether the viewer holds `staff:create`, which issues set-password links. */
  canSendLink: boolean;
  /** The viewer's own user id: nobody may change their own role here. */
  selfId: string | null;
  busyUserId: string | null;
  onAssign: (user: StaffMember, role: string) => void;
  /** Issue a fresh set-password link for the member (needs staff:create). */
  onSendLink: (user: StaffMember) => void;
  /** Let a member locked by wrong passwords sign in again (needs staff:edit). */
  onUnlock: (user: StaffMember) => void;
  /** Switch a member's account off or back on (needs staff:edit). */
  onSetActive: (user: StaffMember, active: boolean) => void;
};

/** Every staff account with its role, and a selector to move it to another role. */
export function StaffRolesTable({ staff, roles, canAssign, canSendLink, selfId, busyUserId, onAssign, onSendLink, onUnlock, onSetActive }: Props) {
  const { t } = useTranslation();
  const assignable = roles.filter((r) => r.key !== PATIENT_ROLE_KEY);
  const roleName = (key: string) => roles.find((r) => r.key === key)?.name ?? key;

  if (staff.length === 0) {
    return <EmptyState icon={FaUserSlash} title={t("roles.noStaff")} />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="table-cards w-full text-sm">
        <thead>
          <tr className="border-b border-ink-200 text-start text-[13px] text-ink-500">
            <th className="px-4 py-3 text-start font-medium">{t("roles.member")}</th>
            <th className="px-4 py-3 text-start font-medium">{t("roles.email")}</th>
            <th className="px-4 py-3 text-start font-medium">{t("roles.role")}</th>
            <th className="px-4 py-3 text-start font-medium">{t("roles.status")}</th>
            {(canSendLink || canAssign) && <th className="px-4 py-3 text-end font-medium">{t("common.actions")}</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-100">
          {staff.map((member) => {
            const isSelf = member.id === selfId;
            const editable = canAssign && !isSelf;
            return (
              <tr key={member.id} className="hover:bg-ink-50/60">
                <td className="card-title px-4 py-3 font-medium text-ink-900">
                  {member.first_name} {member.last_name}
                  {isSelf && <span className="ms-2 text-xs text-ink-400">({t("roles.you")})</span>}
                </td>
                <td className="px-4 py-3 text-ink-600">{member.email}</td>
                <td className="px-4 py-3">
                  {editable ? (
                    <select
                      aria-label={`${t("roles.changeRole")}: ${member.email}`}
                      className={`${inputClass} h-9 w-48 py-1`}
                      value={member.role}
                      disabled={busyUserId === member.id}
                      onChange={(e) => onAssign(member, e.target.value)}
                    >
                      {assignable.map((r) => (
                        <option key={r.key} value={r.key}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-ink-800">{roleName(member.role)}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {member.login_blocked_at ? (
                    <Badge tone="brick">{t("roles.signInLocked")}</Badge>
                  ) : (
                    <Badge tone={member.is_active ? "leaf" : "neutral"}>
                      {member.is_active ? t("roles.active") : t("roles.inactive")}
                    </Badge>
                  )}
                  {/* Swapping who is active gains no place: one who worked lately keeps theirs a while. */}
                  {!member.is_active && member.seat_held_until && (
                    <p className="mt-1 text-xs text-ink-500">
                      {t("roles.seatHeldUntil").replace("{date}", formatDateBeirut(member.seat_held_until))}
                    </p>
                  )}
                </td>
                {(canSendLink || canAssign) && (
                  <td className="px-4 py-3 text-end">
                    {canAssign && !isSelf && member.login_blocked_at && (
                      member.role === ADMIN_ROLE_KEY ? (
                        <span className="text-xs text-ink-500">{t("roles.unlockByBasmaflow")}</span>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busyUserId === member.id}
                          onClick={() => onUnlock(member)}
                        >
                          {t("roles.unlock")}
                        </Button>
                      )
                    )}
                    {canSendLink && !isSelf && member.is_active && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busyUserId === member.id}
                        onClick={() => onSendLink(member)}
                        title={t("roles.sendLinkHint")}
                      >
                        {t("roles.sendLink")}
                      </Button>
                    )}
                    {editable && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busyUserId === member.id}
                        onClick={() => onSetActive(member, !member.is_active)}
                      >
                        {member.is_active ? t("roles.deactivate") : t("roles.reactivate")}
                      </Button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
