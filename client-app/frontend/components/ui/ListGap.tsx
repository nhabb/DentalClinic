"use client";

import type { ReactNode } from "react";
import { FaExclamationTriangle } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { useTranslation } from "@/lib/i18n";

/**
 * What an API list shows when it has no rows: still loading, could not
 * load (with a retry), or truly empty (`children`). Only the last may say
 * "nothing": a list that has not answered yet, or failed, must never claim
 * there is nothing to show while a figure beside it says otherwise.
 */
export function ListGap({
  list,
  what,
  children,
}: {
  list: { loading: boolean; error: boolean; reload: () => Promise<void> };
  /** What the list holds, for the error line: "the unpaid invoices". */
  what: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  if (list.loading) return <LoadingSpinner label={t("uiListGap.loading").replace("{what}", what)} />;
  if (list.error) {
    return (
      <EmptyState
        icon={FaExclamationTriangle}
        title={t("uiListGap.couldNotLoad").replace("{what}", what)}
        description={t("uiListGap.noAnswer")}
        action={
          <Button variant="outline" onClick={() => void list.reload()}>
            {t("common.retry")}
          </Button>
        }
      />
    );
  }
  return <>{children}</>;
}
