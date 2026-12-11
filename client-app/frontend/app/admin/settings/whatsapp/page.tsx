"use client";

import { FaWhatsapp } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { useSettingsData } from "@/components/settings/useSettingsData";
import { ConnectionCard } from "@/components/whatsapp/ConnectionCard";
import { useTranslation } from "@/lib/i18n";
import { usePermissions } from "@/lib/permissions";
import { fetchConnection } from "@/lib/api/whatsapp";

/**
 * The clinic's WhatsApp Business number (Meta's Cloud API), set up once here.
 * The reminders page only uses it; which reminders go out is set there.
 */
export default function WhatsAppSettings() {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const { data: connection, setData, failed, reload } = useSettingsData(fetchConnection);

  return (
    <SettingsSection title={t("settings.whatsappNumber")} description={t("settings.whatsappNumberDesc")}>
      {!can("whatsapp:read") ? null : failed ? (
        <EmptyState
          icon={FaWhatsapp}
          title="The WhatsApp settings could not be loaded."
          action={
            <Button variant="outline" onClick={() => void reload()}>
              Try again
            </Button>
          }
        />
      ) : !connection ? (
        <LoadingSpinner label={t("common.loading")} />
      ) : (
        <ConnectionCard
          connection={connection}
          onChange={(c) => {
            setData(c);
            void reload();
          }}
          canEdit={can("whatsapp:edit")}
          canSend={can("whatsapp:send")}
        />
      )}
    </SettingsSection>
  );
}
