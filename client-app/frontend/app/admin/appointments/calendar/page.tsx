"use client";

import { useState } from "react";
import AdminSidebar from "@/components/ui/AdminSidebar";
import { AdminPageHeader } from "@/components/ui/AdminPageHeader";
import { AppointmentsCalendar } from "@/components/appointments/AppointmentsCalendar";
import { AppointmentsViewSwitch } from "@/components/appointments/AppointmentsViewSwitch";
import { useSignOut } from "@/lib/auth/useSignOut";
import { useTranslation } from "@/lib/i18n";

/** Every appointment of the clinic by month, week or day (`appointments:read`, from /admin/appointments). */
export default function AppointmentsCalendarPage() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const handleLogout = useSignOut();
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen bg-white">
      <AdminSidebar
        activePage="appointments"
        sidebarOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((v) => !v)}
        onLogout={handleLogout}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminPageHeader title={t("appointments.viewCalendar")} />
        <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          <AppointmentsViewSwitch current="calendar" className="mb-5" />
          <AppointmentsCalendar />
        </main>
      </div>
    </div>
  );
}
