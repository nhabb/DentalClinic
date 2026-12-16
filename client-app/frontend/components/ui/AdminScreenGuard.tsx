"use client";

import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { screenPermission } from "@/lib/adminAccess";
import { usePermissions } from "@/lib/permissions";
import { featureOfPermission, planIncludes, PLANS_PAGE } from "@/lib/plan";
import { planWithFeature, usePlans } from "@/lib/usePlans";
import { useTranslation } from "@/lib/i18n";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Shows an admin screen only when the role holds the permission the screen's
 * API needs (lib/adminAccess.ts). The API refuses such requests anyway; this
 * spares the user a page full of errors and keeps menus honest. When only the
 * clinic's plan leaves the screen out, its admin is told which plan has it.
 */
export function AdminScreenGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { loading, user, can, lockedByPlan } = usePermissions();
  const needed = screenPermission(pathname);
  const { t } = useTranslation();

  // Login page, open screens, or still resolving the user: render as is.
  if (!needed || loading || !user) return <>{children}</>;
  if (can(needed)) return <>{children}</>;
  if (lockedByPlan(needed)) return <NotInPlan permission={needed} />;
  // The plan leaves it out, for staff who are not the clinic's admin: no
  // role can be given it, so the Roles page is no help.
  const feature = featureOfPermission(needed);
  if (feature && !planIncludes(user.access, feature)) return <PlanLeavesOut feature={feature} />;

  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-6">
      <div className="w-full max-w-md">
        <h1 className="text-lg font-semibold text-ink-900">{t("uiGuard.notForRole")}</h1>
        <p className="mt-2 text-sm text-ink-600">
          {fillIn(t("uiGuard.roleLacks"), {
            role: <span className="font-medium text-ink-900">{user.role}</span>,
            permission: <code className="rounded-md bg-ink-100 px-1.5 py-0.5 text-xs text-ink-800">{needed}</code>,
          })}
        </p>
        <Link href="/admin" className={cn(buttonVariants(), "mt-5")}>
          {t("patientPortal.backToDashboard")}
        </Link>
      </div>
    </main>
  );
}

/** A translated sentence with elements in place of its {placeholders}, wherever each language puts them. */
function fillIn(text: string, parts: Record<string, ReactNode>): ReactNode[] {
  return text.split(/(\{\w+\})/).map((piece, i) => {
    const name = /^\{(\w+)\}$/.exec(piece)?.[1];
    return <Fragment key={i}>{name && name in parts ? parts[name] : piece}</Fragment>;
  });
}

/** What a plan leaves out: its name, which plan has it, and what it does. */
function usePlanLock(permission: string) {
  const { t } = useTranslation();
  const { plans } = usePlans();
  const feature = featureOfPermission(permission) ?? "";
  const name = t(`plan.features.${feature}`);
  const plan = planWithFeature(plans, feature);
  const title = plan
    ? t("plan.lockedTitle").replace("{feature}", name).replace("{plan}", plan.name)
    : t("plan.lockedTitleAny").replace("{feature}", name);
  return { t, feature, title };
}

/** A part of a page the clinic's plan leaves out, shown to its admin: which plan has it, and the way there. */
export function PlanLockNotice({ permission }: { permission: string }) {
  const { t, feature, title } = usePlanLock(permission);
  return (
    <div>
      <p className="text-sm font-semibold text-ink-900">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-ink-600">{t(`plan.featureDesc.${feature}`)}</p>
      <Link href={PLANS_PAGE} className={cn(buttonVariants({ size: "sm" }), "mt-3")}>
        {t("plan.seePlans")}
      </Link>
    </div>
  );
}

/** A screen the clinic's plan leaves out, for staff who cannot change the plan. */
function PlanLeavesOut({ feature }: { feature: string }) {
  const { t } = useTranslation();
  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-6">
      <div className="w-full max-w-md">
        <h1 className="text-lg font-semibold text-ink-900">
          {t("plan.notInClinicPlan").replace("{feature}", t(`plan.features.${feature}`))}
        </h1>
        <Link href="/admin" className={cn(buttonVariants(), "mt-5")}>
          {t("nav.dashboard")}
        </Link>
      </div>
    </main>
  );
}

/** A screen the clinic's plan leaves out: what it does, which plan has it, and the way there. */
function NotInPlan({ permission }: { permission: string }) {
  const { t, feature, title } = usePlanLock(permission);

  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-6">
      <div className="w-full max-w-md">
        <h1 className="text-lg font-semibold text-ink-900">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-600">{t(`plan.featureDesc.${feature}`)}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={PLANS_PAGE} className={buttonVariants()}>
            {t("plan.seePlans")}
          </Link>
          <Link href="/admin" className={buttonVariants({ variant: "outline" })}>
            {t("nav.dashboard")}
          </Link>
        </div>
      </div>
    </main>
  );
}
