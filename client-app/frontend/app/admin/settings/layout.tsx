"use client";

// Clinic settings, one section at a time: the clinic (details, address and
// hours, branches, subscription), its lists, its messaging channels, the
// person's own look and language, and Roles & access. Opened from the menu
// under the name. Reminders are not here: they are work, in the sidebar.
//
// Every section is shown to the staff who may see it and editable only with
// the permission its API needs; the API refuses the rest anyway.

import { useState, type ReactNode } from "react";
import AdminSidebar from "@/components/ui/AdminSidebar";
import { AdminPageHeader } from "@/components/ui/AdminPageHeader";
import { SettingsNav } from "@/components/settings/SettingsNav";
import { useTranslation } from "@/lib/i18n";
import { useSignOut } from "@/lib/auth/useSignOut";

export default function SettingsLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const handleLogout = useSignOut();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="min-h-screen bg-white flex">
      <AdminSidebar sidebarOpen={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col min-w-0">
        <AdminPageHeader title={t("settings.title")} subtitle={t("settings.subtitle")} />

        <main className="flex-1 overflow-auto">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-8 md:flex-row md:gap-10">
            <SettingsNav />
            <div className="min-w-0 max-w-3xl flex-1">{children}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
