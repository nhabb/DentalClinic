"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/lib/permissions";
import { screenPermission } from "@/lib/adminAccess";
import { useTranslation } from "@/lib/i18n";

const TABS = [
  { href: "/admin", labelKey: "nav.dashboard" },
  { href: "/admin/appointments/analytics", labelKey: "nav.appointments" },
  { href: "/admin/patients/analytics", labelKey: "nav.patients" },
  { href: "/admin/billing/analytics", labelKey: "adminDashboard.home.reportInvoices" },
  { href: "/admin/expenses/analytics", labelKey: "nav.expenses" },
  { href: "/admin/inventory/analytics", labelKey: "nav.inventory" },
] as const;

/**
 * The dashboard and its five report pages as one row of tabs, at the top of
 * each of them; a report shows only to whoever may open it.
 */
export function DashboardTabs({ className }: { className?: string }) {
  const pathname = usePathname();
  const { can } = usePermissions();
  const { t } = useTranslation();
  const tabs = TABS.filter((tab) => {
    if (tab.href === pathname) return true;
    const needed = screenPermission(tab.href);
    return !needed || can(needed);
  });
  if (tabs.length < 2) return null;
  return (
    <nav
      aria-label={t("nav.dashboard")}
      className={cn(
        // A row of its own (flex, not inline-flex): a page's period picker after it starts on the next line.
        "flex w-fit max-w-full items-center gap-0.5 overflow-x-auto rounded-lg bg-ink-100 p-0.5 [scrollbar-width:none]",
        className,
      )}
    >
      {tabs.map(({ href, labelKey }) => {
        const current = href === pathname;
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
              current ? "bg-white text-ink-900 ring-1 ring-ink-200" : "text-ink-500 hover:text-ink-900",
            )}
          >
            {t(labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}
