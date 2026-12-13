"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { screenPermission } from "@/lib/adminAccess";
import { usePermissions } from "@/lib/permissions";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Shows an admin screen only when the role holds the permission the screen's
 * API needs (lib/adminAccess.ts). The API refuses such requests anyway; this
 * spares the user a page full of errors and keeps menus honest.
 */
export function AdminScreenGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { loading, user, can } = usePermissions();
  const needed = screenPermission(pathname);

  // Login page, open screens, or still resolving the user: render as is.
  if (!needed || loading || !user) return <>{children}</>;
  if (can(needed)) return <>{children}</>;

  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-6">
      <div className="w-full max-w-md">
        <h1 className="text-lg font-semibold text-ink-900">This section is not available to your role</h1>
        <p className="mt-2 text-sm text-ink-600">
          Your role <span className="font-medium text-ink-900">{user.role}</span> does not have the permission{" "}
          <code className="rounded-md bg-ink-100 px-1.5 py-0.5 text-xs text-ink-800">{needed}</code>. A clinic
          administrator can grant it on the Roles page.
        </p>
        <Link href="/admin" className={cn(buttonVariants(), "mt-5")}>
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
