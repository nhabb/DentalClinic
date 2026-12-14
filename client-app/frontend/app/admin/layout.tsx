"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { apiFetch } from "@/lib/api/client";

// Runs before paint on the client; falls back to useEffect during SSR.
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;
import { useRouter, usePathname } from "next/navigation";
import { safeStorage } from "@/lib/browser-compat";
import { ensureSession, isStaffRole } from "@/lib/auth/session";
import AgentChat from "@/components/ui/AgentChat";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { AdminScreenGuard } from "@/components/ui/AdminScreenGuard";
import { SubscriptionNotice } from "@/components/settings/SubscriptionNotice";
import { TableCardLabels } from "@/components/ui/TableCardLabels";
import { clearPreferences, useStaffPreferences } from "@/lib/preferences";
import { usePermissions } from "@/lib/permissions";
import { PAUSED_PAGE } from "@/lib/plan";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [doctorName, setDoctorName] = useState("Doctor");
  const [doctorId, setDoctorId] = useState<number | undefined>();
  // Start as true for login page so it renders immediately without a flash
  const [authChecked, setAuthChecked] = useState(pathname.includes("/login"));

  useIsomorphicLayoutEffect(() => {
    // Run once on mount only — re-running on tab focus / router refresh
    // would reset authChecked and cause spurious sign-outs.
    if (pathname.includes("/login")) {
      setAuthChecked(true);
      return;
    }
    // The session cookie decides; a new tab gets its role from /auth/me.
    ensureSession().then((session) => {
      if (session && isStaffRole(session.role)) setAuthChecked(true);
      else {
        // The early script dressed this /admin page; the login page is not the staff app.
        clearPreferences();
        router.push("/login");
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {

    const resolveSignedInUser = async () => {
      const res = await apiFetch(`/api/auth/me`);
      if (!res.ok) return;
      const user = await res.json();
      if (user?.id) {
        setDoctorId(Number(user.id));
        setDoctorName(`${user.first_name} ${user.last_name}`);
      }
    };

    const loadUser = async () => {
      // 1. Prefer the userId written at login (covers both email/password and OAuth flows)
      const storedUserId = safeStorage.getItem("userId");
      if (storedUserId) {
        setDoctorId(Number(storedUserId));
        // Name will be resolved by the agent service from the DB using this ID
        return;
      }

      // 2. Fall back: ask the API who the session belongs to (a new tab).
      try {
        await resolveSignedInUser();
        return;
      } catch {}

      // 3. Last resort: use the name stored in adminUser (no ID lookup possible)
      try {
        const stored = safeStorage.getItem("adminUser");
        if (stored) {
          const u = JSON.parse(stored);
          if (u?.first_name) setDoctorName(`${u.first_name} ${u.last_name}`.trim());
        }
      } catch {}
    };

    loadUser();
  }, []);

  // Hide chat on login page
  const showChat = !pathname.includes("/login");
  // The signed-in staff member's own look: light or dark, and an accent.
  useStaffPreferences(authChecked && showChat);

  // A frozen clinic (trial ended, payment too late) has one page: why, and how to continue.
  const { user, can } = usePermissions();
  const frozen = user?.access?.mode === "frozen";
  useEffect(() => {
    if (frozen) router.replace(PAUSED_PAGE);
  }, [frozen, router]);

  if (!authChecked || frozen) return null;

  return (
    <>
      <AdminScreenGuard>{children}</AdminScreenGuard>
      {/* The assistant only for a role, and a plan, that include it. */}
      {showChat && can("agent:use") && <AgentChat doctorName={doctorName} doctorId={doctorId} />}
      {showChat && <CommandPalette />}
      {showChat && <SubscriptionNotice />}
      {showChat && <TableCardLabels />}
    </>
  );
}
