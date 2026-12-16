"use client";

import { useCallback, useEffect, useState } from "react";
import { usePermissions } from "@/lib/permissions";
import { useTranslation } from "@/lib/i18n";
import { featureOfPermission, planIncludes } from "@/lib/plan";
import { PlanLockNotice } from "@/components/ui/AdminScreenGuard";
import { Tabs } from "@/components/ui/Tabs";
import { SettingsSection } from "@/components/settings/SettingsSection";
import {
  createLab,
  createSpecialist,
  deleteLab,
  deleteSpecialist,
  fetchLabs,
  fetchSpecialists,
  updateLab,
  updateSpecialist,
} from "@/lib/api/work-case";
import { ListEditor } from "@/components/settings/lists/ListEditor";
import { RoomsEditor } from "@/components/settings/lists/RoomsEditor";
import { DirectoryEditor, type DirectoryRow } from "@/components/settings/lists/DirectoryEditor";
import { AssistantsSection } from "@/components/settings/lists/AssistantsSection";
import { LISTS_SUBTITLE, LISTS_TITLE, TAB_WORD, type ListsTab } from "@/components/settings/lists/lists-words";

const TABS: ListsTab[] = ["treatments", "lab", "outside", "sources", "rooms", "assistants"];

/** The tabs a plan feature owns, and the permission each opens with. */
const FEATURE_TAB: Partial<Record<ListsTab, string>> = {
  lab: "lab:read",
  outside: "specialists:read",
  rooms: "rooms:read",
};

/**
 * Settings -> Lists: everything the clinic picks from, in one place. Its
 * treatments; its labs, what they make and the materials; the outside doctors
 * it works with; where its patients come from; its assistants. Statuses are not lists and stay fixed. Each
 * part is editable with its own permission and read-only otherwise.
 */
export default function ListsPage() {
  const { can, lockedByPlan, user } = usePermissions();
  const { t } = useTranslation();
  const [tab, setTab] = useState<ListsTab>("treatments");
  // A tab whose feature the plan leaves out shows to the admin, locked, and to nobody else.
  const tabs = TABS.filter((id) => {
    const need = FEATURE_TAB[id];
    if (!need || can(need) || lockedByPlan(need)) return true;
    const feature = featureOfPermission(need);
    return !feature || planIncludes(user?.access, feature);
  });
  const shown = tabs.includes(tab) ? tab : "treatments";
  // Without the permission: the plan's lock for the admin, else the role's words.
  const lacking = (permission: string, what: string) =>
    lockedByPlan(permission) ? <PlanLockNotice permission={permission} /> : <NoAccess what={what} />;

  // ?tab=lab and the like land on that part; read after mount (the page is server-rendered first).
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("tab");
    if (TABS.includes(wanted as ListsTab)) setTab(wanted as ListsTab);
  }, []);

  const pick = (next: ListsTab) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  };

  const settings = can("clinic:settings");
  const loadLabs = useCallback(async () => (await fetchLabs()) as unknown as DirectoryRow[], []);
  const loadSpecialists = useCallback(async () => (await fetchSpecialists()) as unknown as DirectoryRow[], []);

  return (
    <SettingsSection title={t(LISTS_TITLE)} description={t(LISTS_SUBTITLE)}>
      <div className="flex flex-col gap-5">
        <Tabs label={t(LISTS_TITLE)} variant="underline" value={shown} onChange={pick} items={tabs.map((id) => ({ id, label: t(TAB_WORD[id]) }))} />

        {shown === "treatments" &&
          (can("records:read") ? (
            <ListEditor list="procedures" canEdit={settings} />
          ) : (
            <NoAccess what={t("deskLists.what.treatments")} />
          ))}

        {shown === "lab" &&
          (can("lab:read") ? (
            <>
              <DirectoryEditor
                title={t("deskLists.labs.title")}
                help={t("deskLists.labs.help")}
                words={{
                  loadFailed: t("deskLists.labs.loadFailed"),
                  empty: t("deskLists.labs.empty"),
                  add: t("deskLists.labs.add"),
                }}
                fields={[
                  {
                    key: "name",
                    label: t("roles.name"),
                    required: true,
                    placeholder: t("deskLists.labs.namePlaceholder"),
                  },
                  {
                    key: "phone",
                    label: t("deskLists.labs.phoneWhatsapp"),
                    type: "phone",
                  },
                  { key: "email", label: t("settings.email"), placeholder: "cases@dentalartlab.com" },
                  {
                    key: "contact_person",
                    label: t("deskLists.labs.contactPerson"),
                    placeholder: t("deskLists.labs.contactPlaceholder"),
                  },
                  {
                    key: "turnaround_days",
                    label: t("deskLists.labs.daysToDeliver"),
                    type: "number",
                    placeholder: "7",
                  },
                ]}
                load={loadLabs}
                create={(body) => createLab(body as Parameters<typeof createLab>[0])}
                update={(id, body) => updateLab(id, body)}
                remove={deleteLab}
                can={{
                  create: can("lab:create"),
                  edit: can("lab:edit"),
                  delete: can("lab:delete"),
                }}
              />
              {/* The API asks for the lab feature too (lab:edit) to change these. */}
              <ListEditor list="lab-work-types" canEdit={settings && can("lab:edit")} />
              <ListEditor list="lab-materials" canEdit={settings && can("lab:edit")} />
            </>
          ) : (
            lacking("lab:read", t("deskLists.what.labs"))
          ))}

        {shown === "outside" &&
          (can("specialists:read") ? (
            <DirectoryEditor
              title={t("plan.features.specialists")}
              help={t("deskLists.outside.help")}
              words={{
                loadFailed: t("deskLists.outside.loadFailed"),
                empty: t("deskLists.outside.empty"),
                add: t("deskLists.outside.add"),
              }}
              fields={[
                {
                  key: "name",
                  label: t("roles.name"),
                  required: true,
                  placeholder: t("deskLists.outside.namePlaceholder"),
                },
                {
                  key: "specialty",
                  label: t("signup.specialty"),
                  required: true,
                  placeholder: t("deskLists.outside.specialtyPlaceholder"),
                },
                { key: "phone", label: t("settings.phone"), type: "phone" },
                {
                  key: "clinic_name",
                  label: t("deskLists.outside.theirClinic"),
                  placeholder: t("deskLists.outside.clinicPlaceholder"),
                },
              ]}
              load={loadSpecialists}
              create={(body) => createSpecialist(body as Parameters<typeof createSpecialist>[0])}
              update={(id, body) => updateSpecialist(id, body)}
              remove={deleteSpecialist}
              can={{
                create: can("specialists:create"),
                edit: can("specialists:edit"),
                delete: can("specialists:delete"),
              }}
            />
          ) : (
            lacking("specialists:read", t("deskLists.what.outside"))
          ))}

        {shown === "sources" &&
          (can("patients:read") ? (
            <ListEditor list="patient-sources" canEdit={settings} />
          ) : (
            <NoAccess what={t("deskLists.what.sources")} />
          ))}

        {shown === "rooms" &&
          (can("rooms:read") ? (
            <RoomsEditor can={{ create: can("rooms:create"), edit: can("rooms:edit"), delete: can("rooms:delete") }} />
          ) : (
            lacking("rooms:read", t("deskLists.what.rooms"))
          ))}

        {shown === "assistants" && <AssistantsSection canRead={can("staff:read")} canCreate={can("staff:create")} />}
      </div>
    </SettingsSection>
  );
}

function NoAccess({ what }: { what: string }) {
  const { t } = useTranslation();
  return <p className="text-sm text-ink-500">{t("deskLists.noAccess").replace("{what}", what)}</p>;
}
