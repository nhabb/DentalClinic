"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/lib/permissions";
import { screenPermission } from "@/lib/adminAccess";
import { useTranslation } from "@/lib/i18n";

/** The dashboard's sections, top to bottom; a report shows to whoever may open its screen. */
export const DASHBOARD_SECTIONS = [
  { id: "today", labelKey: "nav.dashboard", screen: null },
  { id: "appointments", labelKey: "nav.appointments", screen: "/admin/appointments/analytics" },
  { id: "patients", labelKey: "nav.patients", screen: "/admin/patients/analytics" },
  { id: "invoices", labelKey: "adminDashboard.home.reportInvoices", screen: "/admin/billing/analytics" },
  { id: "expenses", labelKey: "nav.expenses", screen: "/admin/expenses/analytics" },
  { id: "inventory", labelKey: "nav.inventory", screen: "/admin/inventory/analytics" },
] as const;

export type DashboardSectionId = (typeof DASHBOARD_SECTIONS)[number]["id"];

/** The sections the signed-in person may see. */
export function useDashboardSections() {
  const { can } = usePermissions();
  return DASHBOARD_SECTIONS.filter((s) => {
    if (!s.screen) return true;
    const needed = screenPermission(s.screen);
    return !needed || can(needed);
  });
}

/**
 * Every dashboard on one page, and this row in its pinned header to jump
 * between them; the section in view is marked as you scroll.
 */
export function DashboardTabs({ className }: { className?: string }) {
  const { t } = useTranslation();
  const sections = useDashboardSections();
  const [active, setActive] = useState<string>("today");
  const navRef = useRef<HTMLElement>(null);
  const arrived = useRef(false);

  // Arriving with an address that names a section (an old report link, /admin#inventory): go there.
  // The page draws its sections after its own permission check, which can finish after this row's,
  // so the section is looked for a few times. What loads above it afterwards pushes it down, so it is
  // held in view while the page settles, until the person scrolls, clicks or types, or fifteen seconds
  // pass (a slow database is slow).
  useEffect(() => {
    if (arrived.current) return;
    const id = location.hash.slice(1);
    if (!id || !sections.some((s) => s.id === id)) return;

    let retry = 0;
    let tries = 0;
    let release = () => {};
    const hold = (el: HTMLElement) => {
      const go = () => el.scrollIntoView({ block: "start" });
      requestAnimationFrame(go);
      if (!("ResizeObserver" in window)) {
        arrived.current = true;
        return;
      }
      const ro = new ResizeObserver(go);
      // The block holding the sections grows as they load (the body keeps its own height).
      ro.observe(el.parentElement ?? document.body);
      // Only a real end marks the arrival done; an effect cleanup (React mounts twice in development) does not.
      const done = () => {
        release();
        arrived.current = true;
      };
      const timer = window.setTimeout(done, 15000);
      const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
      release = () => {
        ro.disconnect();
        window.clearTimeout(timer);
        for (const type of events) window.removeEventListener(type, done);
      };
      for (const type of events) window.addEventListener(type, done, { passive: true });
    };
    const find = () => {
      const el = document.getElementById(id);
      if (el) hold(el);
      else if (tries++ < 50) retry = window.setTimeout(find, 100);
    };
    find();
    return () => {
      window.clearTimeout(retry);
      release();
    };
  }, [sections]);

  // The row sits in the pinned page header; the window is what scrolls.
  useEffect(() => {
    const onScroll = () => {
      // A section counts as the one in view once its heading is near the top, just under this row.
      const line = (navRef.current?.getBoundingClientRect().bottom ?? 0) + 120;
      let current: string = sections[0]?.id ?? "today";
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= line) current = s.id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [sections]);

  const jump = (id: string) => (e: React.MouseEvent) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", id === "today" ? location.pathname : `#${id}`);
  };

  if (sections.length < 2) return null;
  return (
    <nav
      ref={navRef}
      aria-label={t("nav.dashboard")}
      className={cn(
        "flex w-fit max-w-full items-center gap-0.5 overflow-x-auto rounded-lg bg-ink-100 p-0.5 [scrollbar-width:none]",
        className,
      )}
    >
      {sections.map(({ id, labelKey }) => (
        <a
          key={id}
          href={`#${id}`}
          onClick={jump(id)}
          aria-current={active === id ? "true" : undefined}
          className={cn(
            "shrink-0 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
            active === id ? "bg-white text-ink-900 ring-1 ring-ink-200" : "text-ink-500 hover:text-ink-900",
          )}
        >
          {t(labelKey)}
        </a>
      ))}
    </nav>
  );
}
