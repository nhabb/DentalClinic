"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, Building2, CreditCard, LayoutDashboard, LogOut, PanelLeft, Plus, Settings, ShieldCheck, Users } from "lucide-react";
import { ClinicName } from "@/components/ui/ClinicName";
import { cn } from "@/lib/utils";
import type { PlatformUser } from "@/lib/auth";
import { BrandMark } from "@/components/brand/BrandMark";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/organizations", label: "Clinics", icon: Building2, exact: false },
  { href: "/accounts", label: "Accounts", icon: Users, exact: false },
  { href: "/ai-usage", label: "AI usage", icon: Bot, exact: false },
  { href: "/billing", label: "Billing", icon: CreditCard, exact: false },
  { href: "/admins", label: "Platform admins", icon: ShieldCheck, exact: false },
] as const;

interface Props {
  open: boolean;
  onToggle: () => void;
  user: PlatformUser | null;
  onLogout: () => void;
}

/**
 * The console's rail: collapsible on desktop, a bottom bar on phones. The
 * current page is a grey row with a brand icon; nothing moves on hover.
 */
export function Sidebar({ open, onToggle, user, onLogout }: Props) {
  const pathname = usePathname();
  const isActive = (href: string, exact: boolean) => (exact ? pathname === href : pathname.startsWith(href));
  const settingsActive = isActive("/settings", false);

  return (
    <>
      <aside
        className={cn(
          "sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-e border-ink-200 bg-card text-ink-700 lg:flex",
          open ? "w-60" : "w-16",
        )}
      >
        <div className={cn("flex h-[60px] shrink-0 items-center gap-2 border-b border-ink-200", open ? "px-3" : "justify-center px-2")}>
          {open && (
            <Link href="/" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md">
              <BrandMark className="size-7 shrink-0" />
              <ClinicName size="sm" name="Basmaflow" detail="Operator console" />
            </Link>
          )}
          <button
            type="button"
            onClick={onToggle}
            className="shrink-0 rounded-md p-2 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-800"
            aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={open}
          >
            <PanelLeft className="size-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
          {NAV.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                title={!open ? label : undefined}
                className={cn(
                  "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors",
                  active ? "bg-ink-100 font-medium text-ink-900" : "text-ink-600 hover:bg-ink-50 hover:text-ink-900",
                  !open && "justify-center px-0",
                )}
              >
                <Icon className={cn("size-4 shrink-0", active ? "text-brand-600" : "text-ink-400")} />
                {open && <span className="min-w-0 flex-1 truncate">{label}</span>}
              </Link>
            );
          })}

          <div className="pt-3">
            <Link
              href="/organizations/new"
              title={!open ? "Onboard clinic" : undefined}
              aria-label={!open ? "Onboard clinic" : undefined}
              className={cn(
                "flex h-9 items-center gap-2 rounded-md border border-ink-200 px-2.5 text-sm font-medium text-ink-800 transition-colors hover:bg-ink-50",
                !open && "justify-center px-0",
              )}
            >
              <Plus className="size-4 shrink-0 text-ink-500" />
              {open && <span className="truncate">Onboard clinic</span>}
            </Link>
          </div>
        </nav>

        <div className="border-t border-ink-200 p-2">
          <div className={cn("flex items-center gap-2 rounded-md px-1.5 py-1.5", !open && "flex-col px-0")}>
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink-100 text-xs font-semibold text-ink-700"
              title={!open && user ? `${user.first_name} ${user.last_name}` : undefined}
            >
              {initials(user)}
            </span>
            {open && (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-ink-900">
                  {user ? `${user.first_name} ${user.last_name}` : "—"}
                </span>
                <span className="block truncate text-xs text-ink-500">{user?.email ?? ""}</span>
              </span>
            )}
            <Link
              href="/settings"
              title="Settings"
              aria-label="Settings"
              aria-current={settingsActive ? "page" : undefined}
              className={cn(
                "rounded-md p-2 transition-colors hover:bg-ink-100 hover:text-ink-900",
                settingsActive ? "bg-ink-100 text-brand-600" : "text-ink-400",
              )}
            >
              <Settings className="size-4" />
            </Link>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-md p-2 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-900"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Phone: a bottom bar with every destination. */}
      <nav aria-label="Console" className="admin-mobile-nav fixed inset-x-0 bottom-0 z-40 lg:hidden">
        <div className="flex items-stretch border-t border-ink-200 bg-card px-1 pb-[env(safe-area-inset-bottom)]">
          {NAV.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-w-0 flex-1 flex-col items-center gap-1 px-0.5 pb-2 pt-2.5",
                  active ? "text-ink-900" : "text-ink-500",
                )}
              >
                <Icon className={cn("size-[18px]", active && "text-brand-600")} />
                <span className={cn("w-full truncate text-center text-[10px] leading-tight", active && "font-medium")}>{label}</span>
              </Link>
            );
          })}
          <Link
            href="/settings"
            aria-current={settingsActive ? "page" : undefined}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center gap-1 px-0.5 pb-2 pt-2.5",
              settingsActive ? "text-ink-900" : "text-ink-500",
            )}
          >
            <Settings className={cn("size-[18px]", settingsActive && "text-brand-600")} />
            <span className={cn("w-full truncate text-center text-[10px] leading-tight", settingsActive && "font-medium")}>Settings</span>
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="flex min-w-0 flex-1 flex-col items-center gap-1 px-0.5 pb-2 pt-2.5 text-ink-500"
          >
            <LogOut className="size-[18px]" />
            <span className="w-full truncate text-center text-[10px] leading-tight">Sign out</span>
          </button>
        </div>
      </nav>
    </>
  );
}

function initials(user: PlatformUser | null): string {
  if (!user) return "?";
  return `${user.first_name[0] ?? ""}${user.last_name[0] ?? ""}`.toUpperCase() || "?";
}
