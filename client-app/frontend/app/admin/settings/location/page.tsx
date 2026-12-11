"use client";

import { FaMapMarkerAlt } from "react-icons/fa";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { useSettingsData } from "@/components/settings/useSettingsData";
import { useTranslation } from "@/lib/i18n";
import { usePermissions } from "@/lib/permissions";
import { fetchClinicProfile } from "@/lib/api/settings";
import { LocationForm } from "../components/ClinicForms";

/** Where patients find the clinic, when it is open, and its logo. */
export default function LocationSettings() {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const { data: profile, setData: setProfile, failed } = useSettingsData(fetchClinicProfile);

  return (
    <SettingsSection title={t("settings.locationHours")} description={t("settings.locationHoursDesc")}>
      {failed ? (
        <EmptyState icon={FaMapMarkerAlt} title={t("settings.loadFailed")} />
      ) : !profile ? (
        <LoadingSpinner label={t("common.loading")} />
      ) : (
        <LocationForm profile={profile} canEdit={can("clinic:settings")} onSaved={setProfile} />
      )}
    </SettingsSection>
  );
}
