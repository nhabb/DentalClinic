"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { FaArrowLeft } from "react-icons/fa";
import { Avatar } from "@/components/ui/Avatar";
import { ClinicName } from "@/components/ui/ClinicName";
import LanguageSwitcher from "@/components/ui/LanguageSwitcher";
import { BrandMark } from "@/components/brand/BrandMark";
import { useClinicIdentity } from "@/lib/clinic";
import { fetchMyPhoto } from "@/lib/profilePhoto";
import { useTranslation } from "@/lib/i18n";

/**
 * The bar over every patient page: the clinic on one side; on the other the
 * way back to the dashboard (inner pages), the language and the patient's
 * avatar. `children` adds the page's own actions before the avatar (the
 * dashboard's password and sign-out). One bar, so the four patient pages
 * look like one place.
 */
export function PatientHeader({ back = true, children }: { back?: boolean; children?: ReactNode }) {
  const clinic = useClinicIdentity();
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    // The name the sign-in kept for this tab; the photo from the account.
    try {
      const stored = sessionStorage.getItem("adminUser");
      if (stored) {
        const u = JSON.parse(stored);
        setName(`${u.firstName ?? ""} ${u.lastName ?? ""}`.trim());
      }
    } catch {
      // No storage or a bad entry: the avatar shows initials of nothing, which is fine.
    }
    fetchMyPhoto()
      .then(setPhotoUrl)
      .catch(() => {});
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-ink-200 bg-card">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/patient-dashboard" className="flex min-w-0 items-center gap-2.5">
          <BrandMark className="size-9 shrink-0" />
          <ClinicName size="md" name={clinic?.name} detail={clinic?.branch} />
        </Link>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {back && (
            <Link
              href="/patient-dashboard"
              className="inline-flex h-9 items-center gap-2 rounded-md px-2.5 text-sm font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-900"
              aria-label={t("patientPortal.backToDashboard")}
            >
              <FaArrowLeft className="text-xs rtl:rotate-180" aria-hidden />
              <span className="hidden sm:inline">{t("patientPortal.backToDashboard")}</span>
            </Link>
          )}
          {children}
          <LanguageSwitcher variant="ghost" />
          {(photoUrl || name) && <Avatar name={name || "?"} size="sm" src={photoUrl} />}
        </div>
      </div>
    </header>
  );
}
