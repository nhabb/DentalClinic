"use client";

import { useState } from "react";
import AdminSidebar from "@/components/ui/AdminSidebar";
import { AdminPageHeader } from "@/components/ui/AdminPageHeader";
import { AppointmentsViewSwitch } from "@/components/appointments/AppointmentsViewSwitch";
import { FloorBoard } from "@/components/floor/FloorBoard";
import { useSignOut } from "@/lib/auth/useSignOut";

/** Today's patients by room, with their dentist and assistant (`appointments:read`, from /admin/appointments). */
export default function AppointmentsRoomsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const handleLogout = useSignOut();

  return (
    <div className="flex min-h-screen bg-white">
      <AdminSidebar
        activePage="rooms"
        sidebarOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((v) => !v)}
        onLogout={handleLogout}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminPageHeader title="Rooms" subtitle="Who is in which room today, with which dentist and assistant" />
        <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          <AppointmentsViewSwitch current="rooms" className="mb-5" />
          <FloorBoard />
        </main>
      </div>
    </div>
  );
}
