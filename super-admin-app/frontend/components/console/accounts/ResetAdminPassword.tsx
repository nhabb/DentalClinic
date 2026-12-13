"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FaKey } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/Modal";
import { InviteLinkCard } from "@/components/console/InviteLinkCard";
import { ApiError, post } from "@/lib/api";
import type { Invite, OrganizationDetail, PasswordResetResult } from "@/lib/types";

/**
 * The clinic page's shortcut for the most common support call, "the clinic
 * cannot sign in": a new password link emailed to one of its admins (the
 * oldest first, usually the owner). Any other user is reset from Accounts.
 */
export function ResetAdminPassword({ org }: { org: OrganizationDetail }) {
  const admins = org.staff
    .filter((s) => s.role === "admin" && s.email)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ invite: Invite; recipient: string; emailed: boolean } | null>(null);

  const target = admins.find((a) => a.id === chosen) ?? admins[0];

  const close = () => {
    setOpen(false);
    setSent(null);
    setChosen(null);
  };

  const send = async () => {
    if (!target) return;
    setBusy(true);
    try {
      const result = await post<PasswordResetResult>(`/organizations/${org.id}/accounts/${target.id}/password-reset`);
      setSent({ invite: result.invite, recipient: `${target.first_name} ${target.last_name} (${target.email})`, emailed: result.emailed });
      toast.success(result.emailed ? `Password link emailed to ${target.email}` : "Password link issued; copy it below");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Request failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        disabled={admins.length === 0}
        title={admins.length === 0 ? "This clinic has no admin with an email address" : "Email an admin a link to choose a new password"}
      >
        <FaKey /> Reset admin password
      </Button>
      <Modal
        isOpen={open}
        onClose={close}
        title="Reset admin password"
        description={`${org.name}: they get an email with a link to choose a new password. Their current password keeps working until they use it.`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={close}>
              {sent ? "Done" : "Cancel"}
            </Button>
            {!sent && (
              <Button onClick={send} disabled={busy || !target}>
                {busy ? "Sending…" : "Send link"}
              </Button>
            )}
          </div>
        }
      >
        {sent ? (
          <InviteLinkCard invite={sent.invite} recipient={sent.recipient} emailed={sent.emailed} />
        ) : (
          <div className="space-y-3">
            {admins.length > 1 ? (
              <fieldset className="space-y-2">
                <legend className="mb-1 text-sm font-medium text-ink-700">Which admin?</legend>
                {admins.map((a) => (
                  <label key={a.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-ink-200 px-3 py-2 text-sm hover:bg-ink-50">
                    <input type="radio" name="admin" checked={target?.id === a.id} onChange={() => setChosen(a.id)} />
                    <span className="min-w-0">
                      <span className="block font-semibold text-ink-900">
                        {a.first_name} {a.last_name}
                      </span>
                      <span className="block truncate text-xs text-ink-500">{a.email}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            ) : (
              target && (
                <p className="text-sm text-ink-700">
                  Send to <span className="font-semibold text-ink-900">{target.first_name} {target.last_name}</span> ({target.email}).
                </p>
              )
            )}
            {!org.is_active && (
              <p className="rounded-xl bg-honey-50 px-3 py-2 text-xs text-honey-800">
                This clinic is suspended: they can choose a password but cannot sign in until you reactivate it.
              </p>
            )}
            <p className="text-xs text-ink-500">To reset anyone else at this clinic, use Reset password on the Accounts tab.</p>
          </div>
        )}
      </Modal>
    </>
  );
}
