"use client";

import { useCallback, useEffect, useState, type ComponentType } from "react";
import dynamic from "next/dynamic";
import { useTranslation } from "@/lib/i18n";
import { can, fetchMe, usePermissions } from "@/lib/permissions";
import { request } from "@/lib/api/request";
import { dayKey, toCalAppointment, type CalAppointment } from "@/lib/appointments/calendar";
import { useSignOut } from "@/lib/auth/useSignOut";
import AdminSidebar from "@/components/ui/AdminSidebar";
import { AdminPageHeader } from "@/components/ui/AdminPageHeader";
import DashboardAnalytics, { type PeriodAccess } from "@/components/dashboard/DashboardAnalytics";
import { TodaySchedule } from "@/components/dashboard/TodaySchedule";
import { DashboardTabs, useDashboardSections, type DashboardSectionId } from "@/components/dashboard/DashboardTabs";
import { LazySection } from "@/components/dashboard/LazySection";

/** The reports below the morning view, each fetched only when its section is reached. */
const REPORTS: Record<Exclude<DashboardSectionId, "today">, ComponentType> = {
  appointments: dynamic(() => import("@/components/dashboard/reports/AppointmentsReport"), { ssr: false }),
  patients: dynamic(() => import("@/components/dashboard/reports/PatientsReport"), { ssr: false }),
  invoices: dynamic(() => import("@/components/dashboard/reports/InvoicesReport"), { ssr: false }),
  expenses: dynamic(() => import("@/components/dashboard/reports/ExpensesReport"), { ssr: false }),
  inventory: dynamic(() => import("@/components/dashboard/reports/InventoryReport"), { ssr: false }),
};
import {
  NeedsAttention,
  type LowStockItem,
  type RequestsToConfirm,
  type UnpaidSummary,
} from "@/components/dashboard/NeedsAttention";

/** What the signed-in role may read here; a part it may not read is not shown (the API would refuse it). */
interface Access extends PeriodAccess {
  inventory: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rowsOf = (json: any): any[] => (Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : []);
const day = (v: unknown) => (typeof v === "string" ? v.slice(0, 10) : "");
const REQUESTS_SHOWN = 5;
const UNPAID_SHOWN = 5;

/** The full reports, one per area; each shows only to a role that can open it. */
/**
 * The clinic's morning: today's appointments and who is next, what needs
 * attention (requests to confirm, unpaid invoices, low stock), then the
 * period's figures and two charts, with the full reports one link away.
 */
export default function AdminDashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { t, language } = useTranslation();
  const { can: canDo } = usePermissions();
  const handleLogout = useSignOut("/");
  const locale = language === "ar" ? "ar-LB" : language === "fr" ? "fr-FR" : "en-US";
  // Today on the browser's calendar, like the appointments calendar (never the UTC date).
  const [todayKey] = useState(() => dayKey(new Date()));

  const [access, setAccess] = useState<Access | null>(null);
  const [today, setToday] = useState<CalAppointment[] | null>(null);
  const [todayError, setTodayError] = useState(false);
  const [requests, setRequests] = useState<RequestsToConfirm | null | undefined>(null);
  const [unpaid, setUnpaid] = useState<UnpaidSummary | null | undefined>(null);
  const [lowStock, setLowStock] = useState<LowStockItem[] | null | undefined>(null);
  // The period's history is read once the morning view has arrived, so it never waits behind it.
  const [morningLoaded, setMorningLoaded] = useState(false);

  const loadToday = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const json = await request(`/api/appointments?from=${todayKey}&to=${todayKey}&limit=500`, { signal });
        setToday(rowsOf(json).map(toCalAppointment));
        setTodayError(false);
      } catch (e) {
        if (signal?.aborted) return;
        console.error("Dashboard: could not load today's appointments", e);
        setTodayError(true);
      }
    },
    [todayKey],
  );

  const loadRequests = useCallback(
    async (signal?: AbortSignal) => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const json = await request<any>(`/api/appointments?status=scheduled&from=${todayKey}&limit=${REQUESTS_SHOWN}`, { signal });
        setRequests({ total: Number(json?.meta?.total ?? 0), rows: rowsOf(json).map(toCalAppointment) });
      } catch (e) {
        if (signal?.aborted) return;
        console.error("Dashboard: could not load requests to confirm", e);
        setRequests(undefined);
      }
    },
    [todayKey],
  );

  const loadUnpaid = useCallback(async (signal?: AbortSignal) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [list, kpis] = await Promise.all([
        request<any>(`/api/billing/outstanding?page=1&limit=${UNPAID_SHOWN}`, { signal }),
        // The clinic's totals come from the API, not from adding up the five rows shown.
        request<any>("/api/billing/kpis", { signal }).catch(() => null),
      ]);
      setUnpaid({
        count: Number(list?.meta?.total ?? 0),
        owed: kpis?.all_time?.total_outstanding ?? null,
        overdue: kpis?.all_time?.total_overdue ?? null,
        rows: rowsOf(list).map((r) => ({
          id: Number(r.id),
          invoiceNumber: String(r.invoice_number ?? `#${r.id}`),
          patientId: Number(r.patient_id),
          patientName: String(r.patient_name ?? ""),
          remaining: Number(r.remaining ?? 0),
          dueDate: day(r.due_date),
          daysOverdue: Number(r.days_overdue ?? 0),
        })),
      });
    } catch (e) {
      if (signal?.aborted) return;
      console.error("Dashboard: could not load unpaid invoices", e);
      setUnpaid(undefined);
    }
  }, []);

  const loadStock = useCallback(async (signal?: AbortSignal) => {
    try {
      const rows = rowsOf(await request(`/api/inventory?limit=1000`, { signal }))
        .map((item) => {
          const quantity = Number(item.quantity ?? 0);
          const minimum = Number(item.minimum_quantity ?? 0);
          return { id: Number(item.id), name: String(item.name ?? ""), quantity, minimum, out: quantity === 0, low: quantity === 0 || quantity <= minimum };
        })
        .filter((i) => i.low)
        // Out of stock first, then whatever is furthest under its minimum.
        .sort((a, b) => Number(b.out) - Number(a.out) || a.quantity / (a.minimum || 1) - b.quantity / (b.minimum || 1));
      setLowStock(rows.map(({ id, name, quantity, minimum, out }) => ({ id, name, quantity, minimum, out })));
    } catch (e) {
      if (signal?.aborted) return;
      console.error("Dashboard: could not load stock", e);
      setLowStock(undefined);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    // Leaving the dashboard cancels what it still waits for, so the next screen's requests go first.
    const abort = new AbortController();
    (async () => {
      // Who is signed in: shared with the sidebar and the permission checks.
      const me = await fetchMe();
      if (!alive) return;
      const allowed = (permission: string) => !me || can(me, permission);
      const next: Access = {
        appointments: allowed("appointments:read"),
        payments: allowed("billing:read"),
        expenses: allowed("expenses:read"),
        patients: allowed("patients:read"),
        inventory: allowed("inventory:read"),
      };
      setAccess(next);
      if (!next.appointments) setRequests(undefined);
      if (!next.payments) setUnpaid(undefined);
      if (!next.inventory) setLowStock(undefined);

      await Promise.allSettled([
        next.appointments ? loadToday(abort.signal) : null,
        next.appointments ? loadRequests(abort.signal) : null,
        next.payments ? loadUnpaid(abort.signal) : null,
        next.inventory ? loadStock(abort.signal) : null,
      ]);
      if (alive) setMorningLoaded(true);
    })();
    return () => {
      alive = false;
      abort.abort();
    };
  }, [loadToday, loadRequests, loadUnpaid, loadStock]);

  /** After an appointment changed from the dashboard: today and the waiting requests read again. */
  const reloadAppointments = () => {
    void loadToday();
    void loadRequests();
  };

  const sections = useDashboardSections();
  const showToday = access?.appointments !== false;
  const showAttention = !access || access.appointments || access.payments || access.inventory;

  return (
    <div className="flex min-h-screen bg-white">
      <AdminSidebar
        activePage="dashboard"
        sidebarOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        onLogout={handleLogout}
        badges={{ inventory: lowStock?.length ?? 0 }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminPageHeader
          title={t("nav.dashboard")}
          subtitle={new Date().toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })}
          below={<DashboardTabs />}
        />

        <main className="min-w-0 flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          <div id="today" className="scroll-mt-40 space-y-10">
            {(showToday || showAttention) && (
              <div className={showToday && showAttention ? "grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]" : undefined}>
                {showToday && (
                  <TodaySchedule
                    appointments={today}
                    todayKey={todayKey}
                    error={todayError}
                    canAdd={canDo("appointments:create")}
                    onChanged={reloadAppointments}
                    onRetry={() => {
                      setTodayError(false);
                      setToday(null);
                      void loadToday();
                    }}
                  />
                )}
                {showAttention && (
                  <NeedsAttention
                    requests={requests}
                    unpaid={unpaid}
                    lowStock={lowStock}
                    canConfirm={canDo("appointments:edit")}
                    onConfirmed={reloadAppointments}
                  />
                )}
              </div>
            )}

            {access && morningLoaded && (
              <div className="border-t border-ink-200 pt-8">
                <DashboardAnalytics access={access} />
              </div>
            )}

            {/* Every report on the same page, each loading when it is reached. */}
            {sections
              .filter((s) => s.id !== "today")
              .map((s) => {
                const Report = REPORTS[s.id as Exclude<DashboardSectionId, "today">];
                return (
                  <LazySection key={s.id} id={s.id} title={t(s.labelKey)}>
                    <Report />
                  </LazySection>
                );
              })}
          </div>
        </main>
      </div>
    </div>
  );
}
