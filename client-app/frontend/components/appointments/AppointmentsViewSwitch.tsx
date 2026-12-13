"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/lib/permissions";
import { useTranslation } from "@/lib/i18n";

const VIEWS = [
  { key: "list", href: "/admin/appointments", labelKey: "appointments.viewList", permission: "appointments:read" },
  { key: "calendar", href: "/admin/appointments/calendar", labelKey: "appointments.viewCalendar", permission: "appointments:read" },
  { key: "rooms", href: "/admin/appointments/rooms", labelKey: "appointments.viewRooms", permission: "rooms:read" },
] as const;

/** The ways to see appointments: a day's list, the calendar, or today's rooms; each only to whoever may open it. */
export function AppointmentsViewSwitch({ current, className }: { current: "list" | "calendar" | "rooms"; className?: string }) {
  const { can } = usePermissions();
  const { t } = useTranslation();
  const views = VIEWS.filter((v) => v.key === current || can(v.permission));
  // Nothing to switch to: no switch.
  if (views.length < 2) return null;
  return (
    <nav aria-label={t("appointments.viewSwitchLabel")} className={cn("inline-flex items-center gap-0.5 rounded-lg bg-ink-100 p-0.5", className)}>
      {views.map(({ key, href, labelKey }) => (
        <Link
          key={key}
          href={href}
          aria-current={current === key ? "page" : undefined}
          className={cn(
            "rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
            current === key ? "bg-white text-ink-900 ring-1 ring-ink-200" : "text-ink-500 hover:text-ink-900",
          )}
        >
          {t(labelKey)}
        </Link>
      ))}
    </nav>
  );
}
