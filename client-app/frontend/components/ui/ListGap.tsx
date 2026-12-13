"use client";

import type { ReactNode } from "react";
import { FaExclamationTriangle } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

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
  if (list.loading) return <LoadingSpinner label={`Loading ${what}`} />;
  if (list.error) {
    return (
      <EmptyState
        icon={FaExclamationTriangle}
        title={`Could not load ${what}`}
        description="The server did not answer. Try again in a moment."
        action={
          <Button variant="outline" onClick={() => void list.reload()}>
            Try again
          </Button>
        }
      />
    );
  }
  return <>{children}</>;
}
