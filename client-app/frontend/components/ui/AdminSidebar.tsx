"use client";

import { useState } from "react";
import { ClinicName } from "@/components/ui/ClinicName";
import Link from "next/link";
import { useTranslation } from "@/lib/i18n";
import { usePermissions } from "@/lib/permissions";
import { usePlans, planWithFeature } from "@/lib/usePlans";
import { featureOfPermission } from "@/lib/plan";
import { useClinicIdentity } from "@/lib/clinic";
import { screenPermission } from "@/lib/adminAccess";
import {
  FaChartLine,
  FaCalendarAlt,
  FaBoxes,
  FaUsers,
  FaMoneyBillWave,
  FaWallet,
  FaBars,
  FaEllipsisH,
  FaDoorOpen,
  FaLock,
  FaPaperPlane } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/brand/BrandMark";

type ActivePage =
  | "dashboard"
  | "appointments"
  | "rooms"
  | "inventory"
  | "patients"
  | "money"
  | "notifications"
  | "expenses"
  | "whatsapp"
  | "roles";

type Props = {
  /** Omit on the analytics sub-pages — none of the top-level items should
   * light up there; the Dashboard sub-section highlights itself instead. */
  activePage?: ActivePage;
  sidebarOpen: boolean;
  onToggle: () => void;
  onLogout: () => void;
  /** Accepted for compatibility and ignored: the line under the clinic's
   * name is the same on every page (the person's branch, or nothing). */
  subtitle?: string;
  /** Attention counts per section, e.g. `{ inventory: 3 }` for low stock. */
  badges?: Partial<Record<ActivePage, number>>;
};

const navItems = [
  { id: "dashboard",    href: "/admin",              icon: FaChartLine,         labelKey: "nav.dashboard"    },
  { id: "appointments", href: "/admin/appointments", icon: FaCalendarAlt,       labelKey: "nav.appointments" },
  // Today's patients room by room (also the third view inside Appointments).
  { id: "rooms",        href: "/admin/appointments/rooms", icon: FaDoorOpen,    labelKey: "nav.rooms"        },
  { id: "inventory",    href: "/admin/inventory",    icon: FaBoxes,             labelKey: "nav.inventory"    },
  { id: "patients",     href: "/admin/patients",     icon: FaUsers,             labelKey: "nav.patients"     },
  // Patients' money in one place: find a patient, or the clinic's lists (unpaid, received, prepaid, invoices, quotes).
  { id: "money",        href: "/admin/money",        icon: FaWallet,            labelKey: "nav.money"        },
  // What the clinic pays its suppliers.
  { id: "expenses",     href: "/admin/expenses",     icon: FaMoneyBillWave,     labelKey: "nav.expenses"     },
  // Reminders by WhatsApp and email; the page keeps its /admin/whatsapp address.
  { id: "whatsapp",     href: "/admin/whatsapp",     icon: FaPaperPlane,        labelKey: "nav.reminders"    },
] as const;

// The per-section analytics pages are not listed here: each section's own
// header links to its analytics, and a second list of the same five names
// under Dashboard read as a duplicated menu.

const BAR_IDS: readonly ActivePage[] = ["dashboard", "appointments", "patients", "money"];

/** A count that needs attention (low stock): a status colour, kept small. */
const COUNT_CLASS = "rounded-md bg-honey-100 px-1.5 text-xs font-medium leading-5 text-honey-800 tabular-nums";
const BUBBLE_CLASS =
  "absolute -end-1.5 -top-1 min-w-[15px] rounded-full bg-honey-600 px-1 text-[9px] font-semibold leading-[15px] text-white tabular-nums";

export default function AdminSidebar({
  activePage,
  sidebarOpen,
  onToggle,
  badges,
}: Props) {
  const { t } = useTranslation();
  const clinic = useClinicIdentity();
  const [moreOpen, setMoreOpen] = useState(false);

  // Sections the role may not open are not listed (lib/adminAccess.ts). One
  // only the clinic's plan leaves out is listed to its admin, locked, with the
  // plan that has it: opening it says so and leads to Settings, Subscription.
  const { can, lockedByPlan } = usePermissions();
  // The price list is read only when something is shown locked: most staff never need it.
  const anyLocked = navItems.some((i) => {
    const needed = screenPermission(i.href);
    return needed !== null && !can(needed) && lockedByPlan(needed);
  });
  const { plans } = usePlans(anyLocked);
  const lockOf = (href: string): string | null | false => {
    const needed = screenPermission(href);
    if (!needed || can(needed) || !lockedByPlan(needed)) return false;
    const feature = featureOfPermission(needed);
    return (feature && planWithFeature(plans, feature)?.name) ?? null;
  };
  const visibleNav = navItems
    .filter((i) => {
      const needed = screenPermission(i.href);
      return !needed || can(needed) || lockedByPlan(needed);
    })
    .map((i) => ({ ...i, lock: lockOf(i.href) }));

  const badgeFor = (id: ActivePage) => {
    const n = badges?.[id];
    return n && n > 0 ? n : undefined;
  };

  /* The phone bar holds four destinations plus "More"; five is the most
   * that stays tappable at 360px. The rest move into the sheet. */
  const barItems = visibleNav.filter((i) => BAR_IDS.includes(i.id));
  const sheetItems = visibleNav.filter((i) => !BAR_IDS.includes(i.id));
  const moreInBar = sheetItems.some((i) => i.id === activePage);
  const moreBadgeTotal = sheetItems.reduce((sum, i) => sum + (badgeFor(i.id) ?? 0), 0);

  return (
    <>
      {/* ===================================================================
       * Desktop: a persistent rail that expands to labels.
       * Hidden below lg, where the bottom bar takes over.
       * =================================================================== */}
      <aside
        className={cn(
          "sticky top-0 z-30 hidden h-screen shrink-0 flex-col bg-white text-ink-700 lg:flex",
          "border-e border-ink-200 transition-[width] duration-200 ease-[cubic-bezier(0.22,0.61,0.36,1)]",
          sidebarOpen ? "w-64" : "w-24",
        )}
      >
        {/* Logo + collapse toggle, side by side in both states. Collapsed,
         * the rail is only 96px, so the row drops its padding to px-2 and
         * the two controls sit at opposite ends via justify-between rather
         * than a gap — there isn't room for both a gap and two full-size
         * touch targets. */}
        <div
          className={cn(
            "relative flex items-center border-b border-ink-200",
            sidebarOpen ? "gap-2 p-4" : "justify-between px-2 py-4",
          )}
        >
          <Link
            href="/admin"
            className={cn("flex min-w-0 items-center gap-3 rounded-md outline-none", sidebarOpen && "flex-1")}
          >
            <BrandMark className="size-9 shrink-0" />
            {sidebarOpen && <ClinicName size="sm" name={clinic?.name} detail={clinic?.branch} />}
          </Link>
          <button
            type="button"
            onClick={onToggle}
            className="shrink-0 rounded-md p-2 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-900"
            aria-label={sidebarOpen ? t("uiSidebar.collapse") : t("uiSidebar.expand")}
            aria-expanded={sidebarOpen}
          >
            <FaBars aria-hidden />
          </button>
        </div>

        {/* Navigation */}
        <nav className="relative flex-1 space-y-px overflow-y-auto overflow-x-hidden p-3">
          {visibleNav.map(({ id, href, icon: Icon, labelKey, lock }) => {
            const isActive = activePage === id;
            const badge = badgeFor(id);
            const locked = lock !== false;
            return (
              <Link
                key={id}
                href={href}
                aria-current={isActive ? "page" : undefined}
                title={!sidebarOpen ? (locked ? `${t(labelKey)} · ${t("plan.notInPlan")}` : t(labelKey)) : undefined}
                className={cn(
                  "group flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  isActive ? "bg-brand-50 font-medium text-brand-700" : "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
                  locked && !isActive && "text-ink-400",
                  !sidebarOpen && "justify-center py-2.5",
                )}
              >
                <span className="relative shrink-0">
                  <Icon
                    aria-hidden
                    className={cn(
                      "text-base",
                      isActive ? "text-brand-600" : locked ? "text-ink-300" : "text-ink-400 group-hover:text-ink-600",
                    )}
                  />
                  {locked && !sidebarOpen && (
                    <FaLock aria-hidden className="absolute -bottom-1 -end-1.5 text-[9px] text-ink-400" />
                  )}
                  {/* Collapsed rail cannot show a number, so show a dot. */}
                  {badge && !sidebarOpen && (
                    <span className="absolute -end-1 -top-1 size-2 rounded-full bg-honey-500 ring-2 ring-card" />
                  )}
                </span>

                {sidebarOpen && <span className="min-w-0 flex-1 truncate">{t(labelKey)}</span>}
                {sidebarOpen && locked && (
                  <span className="flex shrink-0 items-center gap-1 text-xs text-ink-400" title={t("plan.notInPlan")}>
                    <FaLock aria-hidden className="text-[10px]" />
                    {lock}
                  </span>
                )}
                {sidebarOpen && !locked && badge && <span className={COUNT_CLASS}>{badge}</span>}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* ===================================================================
       * Mobile: a thumb-reachable bottom bar. An off-canvas drawer would
       * need a trigger in every page header; this needs none, and it keeps
       * the common destinations one tap away. The four busiest sections sit
       * in the bar; the rest move into the "More" sheet.
       *
       * `body:has(.admin-mobile-nav)` in globals.css reserves the space so
       * the bar never covers the last row of a list.
       * =================================================================== */}
      <nav
        aria-label={t("nav.adminPanel")}
        className="admin-mobile-nav fixed inset-x-0 bottom-0 z-40 lg:hidden"
      >
        <div className="flex items-stretch gap-0.5 border-t border-ink-200 bg-card px-1.5 pb-[env(safe-area-inset-bottom)] pt-1">
          {barItems.map(({ id, href, icon: Icon, labelKey }) => {
            const isActive = activePage === id;
            const badge = badgeFor(id);
            return (
              <Link
                key={id}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-md px-1 pb-1.5 pt-2",
                  isActive ? "text-brand-700" : "text-ink-500",
                )}
              >
                <span className="relative">
                  <Icon aria-hidden className="text-[17px]" />
                  {badge && <span className={BUBBLE_CLASS}>{badge > 9 ? "9+" : badge}</span>}
                </span>
                <span className={cn("w-full truncate text-center text-[11px] leading-tight", isActive && "font-medium")}>
                  {t(labelKey)}
                </span>
              </Link>
            );
          })}

          {/* More */}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            aria-haspopup="menu"
            className={cn(
              "relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-md px-1 pb-1.5 pt-2",
              moreInBar ? "text-brand-700" : "text-ink-500",
            )}
          >
            <span className="relative">
              <FaEllipsisH aria-hidden className="text-[17px]" />
              {moreBadgeTotal > 0 && (
                <span className={BUBBLE_CLASS}>{moreBadgeTotal > 9 ? "9+" : moreBadgeTotal}</span>
              )}
            </span>
            <span className={cn("w-full truncate text-center text-[11px] leading-tight", moreInBar && "font-medium")}>
              {t("common.more")}
            </span>
          </button>
        </div>
      </nav>

      {/* "More" bottom sheet */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-ink-950/40 animate-in fade-in-0 duration-150 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMoreOpen(false);
          }}
        >
          <div
            role="menu"
            aria-label={t("common.more")}
            className="w-full rounded-t-lg border-t border-ink-200 bg-card p-2 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl"
          >
            <div aria-hidden className="mx-auto mb-2 h-1 w-10 rounded-full bg-ink-300" />

            <div className="space-y-px">
              {sheetItems.map(({ id, href, icon: Icon, labelKey, lock }) => {
                const isActive = activePage === id;
                const badge = badgeFor(id);
                return (
                  <Link
                    key={id}
                    href={href}
                    role="menuitem"
                    onClick={() => setMoreOpen(false)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-3 text-sm",
                      isActive ? "bg-brand-50 font-medium text-brand-700" : "text-ink-800 hover:bg-ink-50",
                      lock !== false && !isActive && "text-ink-400",
                    )}
                  >
                    <Icon aria-hidden className={cn("shrink-0 text-base", isActive ? "text-brand-600" : "text-ink-400")} />
                    <span className="min-w-0 flex-1 truncate">{t(labelKey)}</span>
                    {lock !== false ? (
                      <span className="flex shrink-0 items-center gap-1 text-xs text-ink-400">
                        <FaLock aria-hidden className="text-[10px]" />
                        {lock}
                      </span>
                    ) : (
                      badge && <span className={COUNT_CLASS}>{badge}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
