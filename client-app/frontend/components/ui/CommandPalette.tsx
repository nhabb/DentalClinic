"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { useTranslation } from "@/lib/i18n";
import { usePermissions } from "@/lib/permissions";
import { screenPermission } from "@/lib/adminAccess";
import { featureOfPermission } from "@/lib/plan";
import { planWithFeature, usePlans } from "@/lib/usePlans";
import { FaLock } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { OPEN_COMMAND_PALETTE } from "@/lib/command-palette";
import {
  FaChartLine,
  FaCalendarAlt,
  FaBoxes,
  FaUsers,
  FaMoneyBillWave,
  FaFileInvoiceDollar,
  FaPlus,
  FaSearch, FaWhatsapp } from "react-icons/fa";

interface NavCommand {
  key: string;
  /** Translation key of the label shown and searched. */
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  /** English search words, matched besides the label in any language. */
  keywords?: string[];
}

const NAV_COMMANDS: NavCommand[] = [
  { key: "dashboard", labelKey: "nav.dashboard", icon: FaChartLine, href: "/admin" },
  { key: "appointments", labelKey: "nav.appointments", icon: FaCalendarAlt, href: "/admin/appointments" },
  { key: "patients", labelKey: "nav.patients", icon: FaUsers, href: "/admin/patients" },
  { key: "inventory", labelKey: "nav.inventory", icon: FaBoxes, href: "/admin/inventory" },
  {
    key: "money",
    labelKey: "nav.money",
    icon: FaFileInvoiceDollar,
    href: "/admin/money",
    keywords: ["billing", "bills", "invoices", "payments", "patient money", "balance"],
  },
  {
    key: "unpaid",
    labelKey: "commandPalette.unpaid",
    icon: FaMoneyBillWave,
    href: "/admin/money?section=unpaid",
    keywords: ["owed", "debts", "overdue", "who owes"],
  },
  {
    key: "received",
    labelKey: "commandPalette.received",
    icon: FaMoneyBillWave,
    href: "/admin/money?section=received",
    keywords: ["take payment", "till", "takings", "receipts", "cash", "payments"],
  },
  {
    key: "whatsapp",
    labelKey: "nav.reminders",
    icon: FaWhatsapp,
    href: "/admin/whatsapp",
    keywords: ["reminders", "messages", "whatsapp", "sms"],
  },
  {
    key: "quotes",
    labelKey: "commandPalette.quotes",
    icon: FaFileInvoiceDollar,
    href: "/admin/money?section=quotes",
    keywords: ["treatment plans", "estimates", "plan", "price"],
  },
  { key: "expenses", labelKey: "nav.expenses", icon: FaMoneyBillWave, href: "/admin/expenses" },
];

/** What each quick action needs; the screen it opens is checked too. */
const ACTION_PERMISSION: Record<string, string> = {
  "new-appointment": "appointments:create",
  "new-patient": "patients:create",
};

const ACTION_COMMANDS: NavCommand[] = [
  { key: "new-appointment", labelKey: "commandPalette.newAppointment", icon: FaPlus, href: "/admin/appointments?new=1" },
  { key: "new-patient", labelKey: "commandPalette.newPatient", icon: FaPlus, href: "/admin/patients?new=1" },
];

const GROUP_CLASS =
  "[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-ink-500";

const ITEM_CLASS =
  "group flex cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 text-sm text-ink-800 data-[selected=true]:bg-ink-100 data-[selected=true]:text-ink-900";

/**
 * Global Cmd/Ctrl+K launcher for clinic navigation. Mounted once in
 * app/admin/layout.tsx so it's reachable from any admin page.
 */
export function CommandPalette() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { can, lockedByPlan } = usePermissions();
  const allowed = (href: string) => {
    const needed = screenPermission(href.split("?")[0]);
    return !needed || can(needed);
  };
  // The clinic's admin still finds a section its plan leaves out: it opens on the page saying so.
  const navCommands = NAV_COMMANDS.filter((c) => {
    const needed = screenPermission(c.href.split("?")[0]);
    return allowed(c.href) || (needed !== null && lockedByPlan(needed));
  });
  // Locked, with the plan that has it (the price list is read only then).
  const lockedHrefs = new Set(navCommands.filter((c) => !allowed(c.href)).map((c) => c.href));
  const { plans } = usePlans(lockedHrefs.size > 0);
  const lockPlanOf = (href: string): string | null => {
    const needed = screenPermission(href.split("?")[0]);
    const feature = needed ? featureOfPermission(needed) : null;
    return (feature && planWithFeature(plans, feature)?.name) ?? null;
  };
  const actionCommands = ACTION_COMMANDS.filter(
    (c) => allowed(c.href) && (!ACTION_PERMISSION[c.key] || can(ACTION_PERMISSION[c.key])),
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    // The header's "…" menu opens it too (Go to).
    const onOpen = () => setOpen(true);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE, onOpen);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE, onOpen);
    };
  }, []);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router],
  );

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label={t("commandPalette.label")}
      shouldFilter
      loop
      overlayClassName="fixed inset-0 z-[60] bg-ink-950/40"
      contentClassName="fixed left-1/2 top-[14vh] z-[60] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-lg border border-ink-200 bg-card shadow-xl outline-none"
    >
      <div className="flex items-center gap-3 border-b border-ink-200 px-4 py-3">
        <FaSearch aria-hidden className="shrink-0 text-sm text-ink-400" />
        <Command.Input
          autoFocus
          placeholder={t("commandPalette.placeholder")}
          className="h-6 w-full bg-transparent text-sm text-ink-900 outline-none placeholder:text-ink-400"
        />
        <kbd className="hidden shrink-0 rounded-md border border-ink-200 px-1.5 py-0.5 text-xs text-ink-500 sm:inline-block">
          Esc
        </kbd>
      </div>

      <Command.List className="max-h-[60vh] overflow-y-auto p-1.5">
        <Command.Empty className="px-4 py-8 text-center text-sm text-ink-500">{t("commandPalette.empty")}</Command.Empty>

        {[
          { heading: t("commandPalette.navigate"), commands: navCommands },
          { heading: t("commandPalette.actions"), commands: actionCommands },
        ].map((group, index) => (
          <div key={group.heading}>
            {index > 0 && <Command.Separator className="my-1.5 h-px bg-ink-200" />}
            <Command.Group heading={group.heading} className={GROUP_CLASS}>
              {group.commands.map(({ key, labelKey, icon: Icon, href, keywords }) => {
                const locked = lockedHrefs.has(href);
                return (
                  <Command.Item
                    key={key}
                    value={t(labelKey)}
                    keywords={keywords}
                    onSelect={() => go(href)}
                    className={cn(ITEM_CLASS, locked && "text-ink-400")}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-ink-400 group-data-[selected=true]:text-ink-600" />
                    {t(labelKey)}
                    {locked && (
                      <span className="ms-auto flex shrink-0 items-center gap-1 text-xs text-ink-400">
                        <FaLock aria-hidden className="text-[10px]" />
                        {lockPlanOf(href) ?? t("plan.notInPlan")}
                      </span>
                    )}
                  </Command.Item>
                );
              })}
            </Command.Group>
          </div>
        ))}
      </Command.List>
    </Command.Dialog>
  );
}
