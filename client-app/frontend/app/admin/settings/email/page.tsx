"use client";

import { FaEnvelope } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { useSettingsData } from "@/components/settings/useSettingsData";
import { EmailCard } from "@/components/whatsapp/EmailCard";
import { useTranslation } from "@/lib/i18n";
import { usePermissions } from "@/lib/permissions";
import { fetchEmailSettings } from "@/lib/api/whatsapp";

/** Who reminder emails come from and where replies go: the platform's server or the clinic's own. */
export default function EmailSettings() {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const { data: email, setData, failed, reload } = useSettingsData(fetchEmailSettings);

  return (
    <SettingsSection title={t("settings.emailSender")} description={t("settings.emailSenderDesc")}>
      {!can("whatsapp:read") ? null : failed ? (
        <EmptyState
          icon={FaEnvelope}
          title="The email settings could not be loaded."
          action={
            <Button variant="outline" onClick={() => void reload()}>
              Try again
            </Button>
          }
        />
      ) : !email ? (
        <LoadingSpinner label={t("common.loading")} />
      ) : (
        <EmailCard email={email} onChange={setData} canEdit={can("whatsapp:edit")} canSend={can("whatsapp:send")} />
      )}
    </SettingsSection>
  );
}
