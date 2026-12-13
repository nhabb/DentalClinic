"use client";

import { useState } from "react";
import AdminSidebar from "@/components/ui/AdminSidebar";
import { AdminPageHeader } from "@/components/ui/AdminPageHeader";
import { AppointmentsViewSwitch } from "@/components/appointments/AppointmentsViewSwitch";
import { FloorBoard } from "@/components/floor/FloorBoard";
import { useSignOut } from "@/lib/auth/useSignOut";
import { useTranslation } from "@/lib/i18n";

/** Today's patients by room, with their dentist and assistant (`rooms:read`; moving them needs `rooms:move`). */
export default function AppointmentsRoomsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const handleLogout = useSignOut();
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen bg-white">
      <AdminSidebar
        activePage="rooms"
        sidebarOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((v) => !v)}
        onLogout={handleLogout}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminPageHeader title={t("appointments.viewRooms")} />
        <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          <AppointmentsViewSwitch current="rooms" className="mb-5" />
          <FloorBoard />
        </main>
      </div>
    </div>
  );
}
