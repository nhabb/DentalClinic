import Link from "next/link";
import { FaCalendarAlt, FaDoorOpen, FaListUl } from "react-icons/fa";
import { cn } from "@/lib/utils";

const VIEWS = [
  { key: "list", href: "/admin/appointments", label: "List", Icon: FaListUl },
  { key: "calendar", href: "/admin/appointments/calendar", label: "Calendar", Icon: FaCalendarAlt },
  { key: "rooms", href: "/admin/appointments/rooms", label: "Rooms", Icon: FaDoorOpen },
] as const;

/** The ways to see appointments: a day's list, the calendar, or today's rooms. */
export function AppointmentsViewSwitch({ current, className }: { current: "list" | "calendar" | "rooms"; className?: string }) {
  return (
    <nav aria-label="Appointments view" className={cn("inline-flex items-center gap-0.5 rounded-xl bg-ink-100 p-1", className)}>
      {VIEWS.map(({ key, href, label, Icon }) => (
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
