"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FaCodeBranch, FaEdit, FaPlus, FaStar, FaTrash } from "react-icons/fa";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { useSettingsData } from "@/components/settings/useSettingsData";
import { useTranslation } from "@/lib/i18n";
import { usePermissions } from "@/lib/permissions";
import { deleteBranch, fetchBranches, makeDefaultBranch, updateBranch, type Branch } from "@/lib/api/settings";
import { BranchModal } from "../components/BranchModal";

/** The clinic's locations: add, edit, make default, deactivate, delete. */
export default function BranchesSettings() {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const { data: branches, failed, reload } = useSettingsData(fetchBranches);
  // undefined: closed; null: adding; a branch: editing it.
  const [editing, setEditing] = useState<Branch | null | undefined>(undefined);
  const [busy, setBusy] = useState<string | null>(null);
  const canEdit = can("branches:edit");
  const canDelete = can("branches:delete");

  const act = async (branch: Branch, run: () => Promise<unknown>, done: string) => {
    setBusy(branch.id);
    try {
      await run();
      toast.success(done);
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("settings.saveFailed"));
    } finally {
      setBusy(null);
    }
  };

  const remove = (branch: Branch) => {
    if (!window.confirm(t("settings.deleteBranchConfirm"))) return;
    void act(branch, () => deleteBranch(branch.id), t("settings.branchDeleted"));
  };

  return (
    <SettingsSection
      title={t("settings.branches")}
      description={t("settings.branchesDesc")}
      action={
        can("branches:create") && (
          <Button size="sm" onClick={() => setEditing(null)}>
            <FaPlus className="me-1.5 text-[10px]" /> {t("settings.addBranch")}
          </Button>
        )
      }
    >
      {failed ? (
        <EmptyState icon={FaCodeBranch} title={t("settings.loadFailed")} />
      ) : !branches ? (
        <LoadingSpinner label={t("common.loading")} />
      ) : branches.length === 0 ? (
        <EmptyState icon={FaCodeBranch} title={t("settings.noBranches")} />
      ) : (
        <Card>
          <ul className="divide-y divide-ink-200/70">
            {branches.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <FaCodeBranch className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink-900">{b.name}</span>
                      {b.code && <span className="text-xs text-ink-500">{b.code}</span>}
                      {b.is_default && <Badge tone="brand">{t("settings.defaultBranch")}</Badge>}
                      {!b.is_active && <Badge tone="neutral">{t("common.inactive")}</Badge>}
                    </div>
                    <p className="truncate text-xs text-ink-500">
                      {[b.address, b.city, b.governate, b.phone].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {canEdit && (
                    <Button variant="ghost" size="sm" disabled={busy === b.id} onClick={() => setEditing(b)}>
                      <FaEdit /> {t("common.edit")}
                    </Button>
                  )}
                  {canEdit && b.is_active && !b.is_default && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy === b.id}
                      onClick={() => act(b, () => makeDefaultBranch(b.id), t("settings.branchSaved"))}
                    >
                      <FaStar /> {t("settings.makeDefault")}
                    </Button>
                  )}
                  {canEdit && !b.is_default && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy === b.id}
                      onClick={() =>
                        act(b, () => updateBranch(b.id, { is_active: !b.is_active }), t("settings.branchSaved"))
                      }
                    >
                      {b.is_active ? t("settings.deactivate") : t("settings.activate")}
                    </Button>
                  )}
                  {canDelete && !b.is_default && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-brick-700 hover:bg-brick-50 hover:text-brick-700"
                      disabled={busy === b.id}
                      onClick={() => remove(b)}
                      aria-label={t("common.delete")}
                    >
                      <FaTrash />
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {editing !== undefined && (
        <BranchModal
          branch={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            void reload();
          }}
        />
      )}
    </SettingsSection>
  );
}
