"use client";

import Link from "next/link";
import { FaCalendarAlt, FaDoorOpen, FaListUl } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/lib/permissions";

const VIEWS = [
  { key: "list", href: "/admin/appointments", label: "List", Icon: FaListUl, permission: "appointments:read" },
  { key: "calendar", href: "/admin/appointments/calendar", label: "Calendar", Icon: FaCalendarAlt, permission: "appointments:read" },
  { key: "rooms", href: "/admin/appointments/rooms", label: "Rooms", Icon: FaDoorOpen, permission: "rooms:read" },
] as const;

/** The ways to see appointments: a day's list, the calendar, or today's rooms; each only to whoever may open it. */
export function AppointmentsViewSwitch({ current, className }: { current: "list" | "calendar" | "rooms"; className?: string }) {
  const { can } = usePermissions();
  const views = VIEWS.filter((v) => v.key === current || can(v.permission));
  // Nothing to switch to: no switch.
  if (views.length < 2) return null;
  return (
    <nav aria-label="Appointments view" className={cn("inline-flex items-center gap-0.5 rounded-xl bg-ink-100 p-1", className)}>
      {views.map(({ key, href, label, Icon }) => (
        <Link
          key={key}
          href={href}
          aria-current={current === key ? "page" : undefined}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors",
            current === key ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-900",
          )}
        >
          <Icon className="text-xs" /> {label}
        </Link>
      ))}
    </nav>
  );
}
