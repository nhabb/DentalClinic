"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import Link from "next/link";
import { FaKey, FaSignOutAlt, FaChevronDown, FaCog } from "react-icons/fa";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Avatar } from "@/components/ui/Avatar";
import { fetchMyPhoto, uploadMyPhoto } from "@/lib/profilePhoto";
import { supabase } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { safeStorage } from "@/lib/browser-compat";
import ChangePasswordModal from "@/components/ui/ChangePasswordModal";
import { useTranslation } from "@/lib/i18n";
import { useSignOut } from "@/lib/auth/useSignOut";

/**
 * Avatar trigger + account menu, mounted in AdminPageHeader so it's present
 * on every admin page. Owns sign-out and change-password directly.
 */
export function ProfileMenu() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [userName, setUserName] = useState("");
  const [email, setEmail] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [userId, setUserId] = useState<number>(0);
  const [isOAuth, setIsOAuth] = useState(false);
  const [userRole, setUserRole] = useState("");
  // Every staff member has a section there: Appearance, their own look.
  const showSettings = true;

  useEffect(() => {
    setUserRole(safeStorage.getItem("userRole") ?? "");
  }, []);

  useEffect(() => {
    const load = async () => {
      let resolvedEmail: string | null = null;
      let name = "";

      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user?.email) resolvedEmail = session.user.email;
      } catch {}

      const stored = sessionStorage.getItem("adminUser");
      if (stored) {
        try {
          const u = JSON.parse(stored);
          if (!resolvedEmail) resolvedEmail = u.email ?? null;
          name = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim();
        } catch {}
      }

      if (name) setUserName(name);
      if (resolvedEmail) {
        setEmail(resolvedEmail);
      }
      fetchMyPhoto().then(setPhotoUrl);

      try {
        const meRes = await apiFetch("/api/auth/me");
        if (meRes.ok) {
          const me = await meRes.json();
          if (me?.id) setUserId(Number(me.id));
          setIsOAuth(!!me?.is_oauth);
        }
      } catch {}
    };
    load();
  }, []);

  const handlePhotoUpload = async (dataUrl: string) => {
    const previous = photoUrl;
    setPhotoUrl(dataUrl);
    try {
      setPhotoUrl(await uploadMyPhoto(userId, dataUrl));
    } catch (err) {
      setPhotoUrl(previous);
      toast.error(err instanceof Error ? err.message : "Could not upload photo.");
    }
  };

  const handleLogout = useSignOut();

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Account menu"
            className="flex shrink-0 items-center gap-1 rounded-lg p-0.5 pe-1.5 transition-colors hover:bg-ink-100"
          >
            <Avatar name={userName || "User"} size="sm" src={photoUrl} />
            <FaChevronDown aria-hidden className="h-2.5 w-2.5 text-ink-400" />
          </button>
        </PopoverTrigger>

        <PopoverContent
          align="end"
          sideOffset={8}
          className="w-64 p-0"
        >
          <div className="flex items-center gap-3 border-b border-ink-200 px-4 py-3">
            <Avatar
              name={userName || "User"}
              size="md"
              src={photoUrl}
              onUpload={userRole === "doctor" ? handlePhotoUpload : undefined}
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink-900">{userName || "User"}</p>
              {email && <p className="truncate text-xs text-ink-500">{email}</p>}
            </div>
          </div>

          <div className="p-1">
            {showSettings && (
              <Link
                href="/admin/settings"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-sm text-ink-800 hover:bg-ink-100"
              >
                <FaCog aria-hidden className="shrink-0 text-ink-500" />
                {t("settings.settings")}
              </Link>
            )}
            {!isOAuth && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setShowChangePassword(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-sm text-ink-800 hover:bg-ink-100"
              >
                <FaKey aria-hidden className="shrink-0 text-ink-500" />
                {t("common.changePassword")}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                handleLogout();
              }}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-sm text-ink-800 hover:bg-ink-100"
            >
              <FaSignOutAlt aria-hidden className="shrink-0 text-ink-500" />
              {t("common.logout")}
            </button>
          </div>
        </PopoverContent>
      </Popover>

      {showChangePassword && userId > 0 && (
        <ChangePasswordModal userId={userId} onClose={() => setShowChangePassword(false)} />
      )}
    </>
  );
}
