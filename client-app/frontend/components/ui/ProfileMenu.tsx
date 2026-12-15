"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FaKey, FaSignOutAlt, FaChevronDown, FaExchangeAlt } from "react-icons/fa";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Avatar } from "@/components/ui/Avatar";
import { fetchMyPhoto, uploadMyPhoto } from "@/lib/profilePhoto";
import { supabase } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { safeStorage } from "@/lib/browser-compat";
import ChangePasswordModal from "@/components/ui/ChangePasswordModal";
import { SwitchClinicModal } from "@/components/ui/SwitchClinicModal";
import type { AccountChoice } from "@/components/auth/ChooseClinic";
import { useTranslation } from "@/lib/i18n";
import { useSignOut } from "@/lib/auth/useSignOut";
import { useImportExport, type ExportData, type Row } from "@/components/ui/useImportExport";
import { HeaderMenuItems, MENU_DIVIDER, MENU_ITEM, type HeaderAction } from "@/components/ui/HeaderMenuItems";

/**
 * The header's one menu, opened from the name and avatar on every admin page
 * (AdminPageHeader): who is signed in, then the page's own actions and
 * export / import, Go to, Language and Settings (HeaderMenuItems), then
 * Change password and Log out. It replaced a separate "…" menu beside it.
 */
export function ProfileMenu({
  actions,
  data,
  filename,
  onImport,
}: {
  /** Page-specific actions, listed first. */
  actions?: HeaderAction[];
  /** When all three are given, Export / Import rows are shown. */
  data?: ExportData;
  filename?: string;
  onImport?: (rows: Row[]) => void | Promise<void>;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  /** The person's other clinics (same email and password), for Switch clinic. */
  const [otherClinics, setOtherClinics] = useState<{ email: string; accounts: AccountChoice[] } | null>(null);
  const [showSwitch, setShowSwitch] = useState(false);
  const [userName, setUserName] = useState("");
  const [email, setEmail] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [userId, setUserId] = useState<number>(0);
  const [isOAuth, setIsOAuth] = useState(false);
  const [userRole, setUserRole] = useState("");
  const hasIo = data !== undefined && !!filename && !!onImport;
  const io = useImportExport({ data: data ?? [], filename: filename ?? "export", onImport: onImport ?? (() => {}) });
  const close = () => setOpen(false);

  useEffect(() => {
    setUserRole(safeStorage.getItem("userRole") ?? "");
  }, []);

  useEffect(() => {
    let live = true;
    apiFetch("/api/auth/accounts")
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { email: string | null; accounts: (AccountChoice & { current: boolean })[] } | null) => {
        const others = body?.accounts.filter((a) => !a.current) ?? [];
        if (live && body?.email && others.length > 0) setOtherClinics({ email: body.email, accounts: others });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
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
      {/* Outside the popover, so an import's file chooser still lands after the menu closes. */}
      {hasIo && io.inputs}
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
          className="w-72 p-0"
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
            <HeaderMenuItems actions={actions} io={hasIo ? io : null} onDone={close} />
            {MENU_DIVIDER}
            {otherClinics && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setShowSwitch(true);
                }}
                className={MENU_ITEM}
              >
                <FaExchangeAlt aria-hidden className="shrink-0 text-ink-500" />
                {t("auth.switchClinic")}
              </button>
            )}
            {!isOAuth && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setShowChangePassword(true);
                }}
                className={MENU_ITEM}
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
              className={MENU_ITEM}
            >
              <FaSignOutAlt aria-hidden className="shrink-0 text-ink-500" />
              {t("common.logout")}
            </button>
          </div>
        </PopoverContent>
      </Popover>

      {showSwitch && otherClinics && (
        <SwitchClinicModal
          email={otherClinics.email}
          accounts={otherClinics.accounts}
          onClose={() => setShowSwitch(false)}
        />
      )}
      {showChangePassword && userId > 0 && (
        <ChangePasswordModal userId={userId} onClose={() => setShowChangePassword(false)} />
      )}
    </>
  );
}
