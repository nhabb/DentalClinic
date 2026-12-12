"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import {
  FaArrowRight,
  FaBell,
  FaBuilding,
  FaCodeBranch,
  FaCreditCard,
  FaEnvelope,
  FaListUl,
  FaMapMarkerAlt,
  FaPalette,
  FaUserShield,
  FaWhatsapp,
} from "react-icons/fa";
import { useTranslation } from "@/lib/i18n";
import { usePermissions } from "@/lib/permissions";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  /** Another page, not a section of Settings: marked with an arrow. */
  leaves?: boolean;
  show: boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

/** The sections of Settings, grouped, each shown only to a role that can see it. */
export function useSettingsSections(): NavGroup[] {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const messaging = can("whatsapp:read");
  const groups: NavGroup[] = [
    {
      label: t("settings.nav.clinic"),
      items: [
        {
          href: "/admin/settings",
          label: t("settings.clinicDetails"),
          icon: FaBuilding,
          show: true,
        },
        {
          href: "/admin/settings/location",
          label: t("settings.nav.location"),
          icon: FaMapMarkerAlt,
          show: true,
        },
        {
          href: "/admin/settings/branches",
          label: t("settings.branches"),
          icon: FaCodeBranch,
          show: true,
        },
        {
          href: "/admin/settings/subscription",
          label: t("settings.nav.subscription"),
          icon: FaCreditCard,
          show: can("clinic:settings"),
        },
      ],
    },
    {
      label: t("settings.nav.work"),
      items: [
        {
          href: "/admin/settings/lists",
          label: t("settings.lists"),
          icon: FaListUl,
          show: ["clinic:settings", "records:read", "lab:read", "specialists:read", "staff:read", "patients:read", "rooms:read"].some(can),
        },
      ],
    },
    {
      label: t("settings.nav.messaging"),
      items: [
        {
          href: "/admin/settings/whatsapp",
          label: t("settings.whatsappNumber"),
          icon: FaWhatsapp,
          show: messaging,
        },
        {
          href: "/admin/settings/email",
          label: t("settings.emailSender"),
          icon: FaEnvelope,
          show: messaging,
        },
        {
          href: "/admin/whatsapp",
          label: t("settings.reminders"),
          icon: FaBell,
          leaves: true,
          show: messaging,
        },
      ],
    },
    {
      label: t("settings.nav.personal"),
      items: [{ href: "/admin/settings/appearance", label: t("settings.appearance"), icon: FaPalette, show: true }],
    },
    {
      label: t("settings.nav.people"),
      items: [
        {
          href: "/admin/roles",
          label: t("settings.access"),
          icon: FaUserShield,
          leaves: true,
          show: can("staff:read"),
        },
      ],
    },
  ];
  return groups.map((g) => ({ ...g, items: g.items.filter((i) => i.show) })).filter((g) => g.items.length > 0);
}

/**
 * The Settings menu: a column of grouped sections beside the page on a wide
 * screen, a scrolling row of chips above it on a phone. One section shows at
 * a time; items that lead to another page carry an arrow.
 */
export function SettingsNav() {
  const pathname = usePathname();
  const groups = useSettingsSections();
  const isActive = (href: string) => pathname === href;

  return (
    <>
      {/* Phone: one scrolling row. */}
      <nav aria-label="Settings" className="-mx-4 overflow-x-auto px-4 md:hidden">
        <ul className="flex w-max gap-2 pb-1">
          {groups
            .flatMap((g) => g.items)
            .map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                    isActive(item.href)
                      ? "border-brand-200 bg-brand-50 text-brand-700"
                      : "border-ink-200 bg-white text-ink-600 hover:bg-ink-50",
                  )}
                >
                  <item.icon className="size-3.5 shrink-0" />
                  {item.label}
                  {item.leaves && <FaArrowRight className="size-2.5 opacity-60 rtl:rotate-180" />}
                </Link>
              </li>
            ))}
        </ul>
      </nav>

      {/* Wide screen: grouped column, kept in view while the section scrolls. */}
      <nav aria-label="Settings" className="hidden w-56 shrink-0 md:block">
        <div className="sticky top-0 flex flex-col gap-5">
          {groups.map((g) => (
            <div key={g.label}>
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-400">{g.label}</p>
              <ul className="flex flex-col gap-0.5">
                {g.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className={cn(
                        "group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                        isActive(item.href)
                          ? "bg-brand-50 text-brand-700"
                          : "text-ink-600 hover:bg-ink-50 hover:text-ink-900",
                      )}
                    >
                      <item.icon
                        className={cn(
                          "size-4 shrink-0",
                          isActive(item.href) ? "text-brand-600" : "text-ink-400 group-hover:text-ink-500",
                        )}
                      />
                      <span className="flex-1">{item.label}</span>
                      {item.leaves && (
                        <FaArrowRight className="size-2.5 text-ink-300 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>
    </>
  );
}
