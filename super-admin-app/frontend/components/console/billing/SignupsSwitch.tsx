"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { ErrorNote } from "@/components/console/ErrorNote";
import { useApi } from "@/lib/useApi";
import { ApiError, put } from "@/lib/api";
import { formatDate } from "@/lib/format";

type Signups = { open: boolean; updated_at: string | null; updated_by: string | null };

/**
 * Whether clinics may start a free trial by themselves on basmaflow.com.
 * Closed, the website asks them to contact Basmaflow and the clinic API
 * refuses a sign-up; clinics added here in the console are never affected.
 * Kept closed until card payments can be taken (2026-12-14).
 */
export function SignupsSwitch() {
  const state = useApi<Signups>("/billing/signups");
  const [busy, setBusy] = useState(false);
  const s = state.data;

  const flip = async () => {
    if (!s) return;
    setBusy(true);
    try {
      await put<Signups>("/billing/signups", { open: !s.open });
      toast.success(s.open ? "Sign-ups closed" : "Sign-ups opened");
      await state.reload();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Request failed");
    } finally {
      setBusy(false);
    }
  };

  if (state.error) return <ErrorNote message={state.error} />;
  if (!s) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-sm text-ink-900">
          {s.open ? <Badge tone="leaf">Open</Badge> : <Badge tone="neutral">Closed</Badge>}
          {s.open
            ? "Clinics can start a 14-day free trial by themselves on basmaflow.com."
            : "The website asks clinics to contact you; nobody can sign up by themselves."}
        </p>
        {s.updated_at && (
          <p className="mt-1 text-xs text-ink-500">
            Last changed {formatDate(s.updated_at)}
            {s.updated_by ? ` by ${s.updated_by}` : ""}
          </p>
        )}
      </div>
      <Button size="sm" variant={s.open ? "outline" : "default"} onClick={flip} disabled={busy}>
        {busy ? "Saving…" : s.open ? "Close sign-ups" : "Open sign-ups"}
      </Button>
    </div>
  );
}
