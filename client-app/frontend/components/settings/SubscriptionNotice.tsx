"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { usePermissions } from "@/lib/permissions";
import { fetchSubscription, type ClinicSubscription, type SubscriptionStatus } from "@/lib/api/subscription";
import { formatDateBeirut } from "@/lib/utils";

const SHOWN_FOR: SubscriptionStatus[] = ["trial", "trial_ended", "overdue"];

/** 90% of the plan's patients used: say so before the desk meets the limit with a patient in front of it. */
function nearPatientLimit(s: ClinicSubscription): boolean {
  const limit = s.access?.max_patients;
  return !!limit && !!s.usage && s.usage.patients >= limit * 0.9;
}
/** Dismissed for the rest of this browser session. */
const DISMISSED_KEY = "bs_subscription_notice_dismissed";

/**
 * A small card at the bottom of the staff app, for whoever manages the
 * clinic's settings, while the clinic is on a free trial, after it ended, or
 * when the subscription is overdue. It leads to Settings -> Subscription.
 * Floating, not a bar: every admin page draws its own sidebar and header.
 */
export function SubscriptionNotice() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { loading, can } = usePermissions();
  const asked = useRef(false);
  const [state, setState] = useState<ClinicSubscription | null>(null);

  useEffect(() => {
    if (loading || asked.current || !can("clinic:settings")) return;
    asked.current = true;
    try {
      if (sessionStorage.getItem(DISMISSED_KEY)) return;
    } catch {
      // Storage blocked: show it, it can still be closed for this page view.
    }
    fetchSubscription()
      .then((s) => (SHOWN_FOR.includes(s.status) || nearPatientLimit(s)) && setState(s))
      .catch(() => {});
  }, [loading, can]);

  if (!state || pathname.startsWith("/admin/settings/subscription")) return null;

  const dismiss = () => {
    setState(null);
    try {
      sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Nothing to remember it in; closed for this page view only.
    }
  };

  const w = (key: string) => t(`settings.subscription.${key}`);
  const late = state.status === "overdue" || state.status === "trial_ended";
  const message =
    state.status === "trial"
      ? state.days_left === 0
        ? w("bannerTrialLastDay")
        : state.days_left === 1
          ? `${w("trialOneDay")}.`
          : w("bannerTrial").replace("{n}", String(state.days_left ?? 0))
      : state.status === "trial_ended"
        ? w("bannerTrialEnded")
        : state.status === "overdue"
          ? state.access?.freezes_on
            ? w("bannerPauses").replace("{date}", formatDateBeirut(state.access.freezes_on))
            : w("bannerOverdue")
          : t("plan.nearLimit")
              .replace("{used}", state.usage.patients.toLocaleString("en-US"))
              .replace("{limit}", (state.access.max_patients ?? 0).toLocaleString("en-US"))
              .replace("{plan}", state.access.plan_name ?? "");
  // A floating note is an overlay, so it keeps a shadow; its colour says only how urgent it is.
  const tone = late ? "border-brick-200 bg-brick-50 text-brick-800" : "border-ink-200 bg-card text-ink-800";

  return (
    <div
      role="status"
      className={`fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-lg items-center gap-3 rounded-lg border px-4 py-3 shadow-lg sm:bottom-6 ${tone}`}
    >
      <p className="min-w-0 flex-1 text-sm leading-snug">{message}</p>
      <Link
        href="/admin/settings/subscription"
        className="shrink-0 rounded-md bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
      >
        {w("bannerAction")}
      </Link>
      <button type="button" onClick={dismiss} aria-label={t("common.close")} className="shrink-0 rounded-md p-1 text-ink-400 hover:text-ink-700">
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
