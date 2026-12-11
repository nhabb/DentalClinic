"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { FaBuilding } from "react-icons/fa";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { useSettingsData } from "@/components/settings/useSettingsData";
import { useTranslation } from "@/lib/i18n";
import { usePermissions } from "@/lib/permissions";
import { fetchOrganization } from "@/lib/api/settings";
import { ClinicDetailsForm } from "./components/ClinicForms";

/** Settings opens on the clinic's details: its name, contact, timezone and currency. */
export default function ClinicDetailsSettings() {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const router = useRouter();
  const { data: org, setData: setOrg, failed } = useSettingsData(fetchOrganization);

  // The messaging channels used to be a block of this page (#messaging).
  useEffect(() => {
    if (window.location.hash === "#messaging") router.replace("/admin/settings/whatsapp");
  }, [router]);

  return (
    <SettingsSection title={t("settings.clinicDetails")} description={t("settings.clinicDetailsDesc")}>
      {failed ? (
        <EmptyState icon={FaBuilding} title={t("settings.loadFailed")} />
      ) : !org ? (
        <LoadingSpinner label={t("common.loading")} />
      ) : (
        <ClinicDetailsForm org={org} canEdit={can("clinic:settings")} onSaved={setOrg} />
      )}
    </SettingsSection>
  );
}
