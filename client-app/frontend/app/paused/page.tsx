"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthShell, AUTH_SUBTITLE, AUTH_TITLE } from "@/components/auth/AuthShell";
import { PlanCards } from "@/components/plans/PlanCards";
import { PayContact } from "@/components/plans/PayContact";
import { buttonVariants } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { useTranslation } from "@/lib/i18n";
import { can, fetchMe, resetMe, type Me } from "@/lib/permissions";
import { usePlans } from "@/lib/usePlans";
import { homeFor } from "@/lib/auth/session";
import { useSignOut } from "@/lib/auth/useSignOut";
import { fetchSubscription, type ClinicSubscription, type PublicPlan } from "@/lib/api/subscription";
import { cn, formatDateBeirut } from "@/lib/utils";

/**
 * Where a frozen clinic's people land (the API answers every other request
 * with clinic_frozen, and apiFetch sends the tab here). The clinic's data is
 * kept; recording a payment in the console thaws it within a minute.
 *   - Whoever manages the clinic's settings: why, the plans, how to pay.
 *   - Other staff: ask the clinic's administrator.
 *   - Patients: contact the clinic.
 */
export default function PausedPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const signOut = useSignOut();
  const [user, setUser] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [sub, setSub] = useState<ClinicSubscription | null>(null);
  const [chosen, setChosen] = useState<PublicPlan | null>(null);
  const payRef = useRef<HTMLDivElement>(null);
  const manages = can(user, "clinic:settings");
  const { plans } = usePlans(manages);

  // The tab's stored copy of the account may be from before the freeze (or
  // the payment): deciding on it would send the tab back and forth. Ask afresh.
  useEffect(() => {
    resetMe();
    fetchMe().then((u) => {
      setUser(u);
      setLoading(false);
    });
  }, []);

  // A payment recorded meanwhile thaws the clinic within a minute: look
  // again every half minute, and when the tab comes back.
  useEffect(() => {
    const again = () => {
      resetMe();
      fetchMe().then((u) => u && setUser(u));
    };
    const timer = window.setInterval(again, 30_000);
    window.addEventListener("focus", again);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", again);
    };
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    // Paid meanwhile, or never frozen: back to work.
    else if (user.access?.mode !== "frozen") router.replace(homeFor(user.role));
    else if (manages) fetchSubscription().then(setSub).catch(() => {});
  }, [loading, user, manages, router]);

  if (loading || !user || user.access?.mode !== "frozen") {
    return (
      <AuthShell>
        <LoadingSpinner />
      </AuthShell>
    );
  }

  const access = user.access;
  // Why it is paused is the clinic's billing business: told to whoever manages its settings.
  const title = !manages
    ? t("paused.titlePaused")
    : access.frozen_reason === "trial_ended"
      ? t("paused.titleTrial")
      : access.frozen_reason === "overdue"
        ? t("paused.titleOverdue")
        : t("paused.titleCanceled");

  const choose = (plan: PublicPlan) => {
    setChosen(plan);
    payRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <AuthShell width={manages ? "lg" : "sm"}>
      <h1 className={AUTH_TITLE}>{title}</h1>
      {manages && access.frozen_since && (
        <p className="mt-1 text-sm text-ink-500">
          {t("paused.since").replace("{date}", formatDateBeirut(access.frozen_since))}
        </p>
      )}

      {manages ? (
        <>
          <p className={AUTH_SUBTITLE}>{t("paused.safe")}</p>
          {plans.length > 0 && (
            <section className="mt-6">
              <h2 className="mb-3 text-sm font-semibold text-ink-900">{t("plan.plansTitle")}</h2>
              <PlanCards plans={plans} currentId={sub?.plan?.id ?? null} onChoose={choose} />
            </section>
          )}
          <section ref={payRef} className="mt-6 scroll-mt-6 border-t border-ink-200 pt-5">
            <h2 className="mb-2 text-sm font-semibold text-ink-900">{t("paused.howToPay")}</h2>
            <PayContact howToPay={sub?.how_to_pay ?? null} cardPayments={sub?.card_payments} plan={chosen} />
          </section>
        </>
      ) : (
        <p className={AUTH_SUBTITLE}>{user.role === "patient" ? t("paused.patient") : t("paused.staff")}</p>
      )}

      <button type="button" onClick={() => signOut()} className={cn(buttonVariants({ variant: "outline" }), "mt-8")}>
        {t("paused.logout")}
      </button>
    </AuthShell>
  );
}
