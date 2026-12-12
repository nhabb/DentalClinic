"use client";

import { useCallback, useEffect, useState } from "react";
import { usePermissions } from "@/lib/permissions";
import { cn } from "@/lib/utils";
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

/**
 * Settings -> Lists: everything the clinic picks from, in one place. Its
 * treatments; its labs, what they make and the materials; the outside doctors
 * it works with; where its patients come from; its assistants. Statuses are not lists and stay fixed. Each
 * part is editable with its own permission and read-only otherwise.
 */
export default function ListsPage() {
  const { can } = usePermissions();
  const [tab, setTab] = useState<ListsTab>("treatments");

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
    <SettingsSection title={LISTS_TITLE} description={LISTS_SUBTITLE}>
      <div className="flex flex-col gap-5">
        <div role="tablist" aria-label="Lists" className="flex flex-wrap gap-1 rounded-xl bg-gray-100 p-1">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => pick(t)}
              className={cn(
                "flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                tab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800",
              )}
            >
              {TAB_WORD[t]}
            </button>
          ))}
        </div>

        {tab === "treatments" &&
          (can("records:read") ? (
            <ListEditor list="procedures" canEdit={settings} />
          ) : (
            <NoAccess what="the treatments" />
          ))}

        {tab === "lab" &&
          (can("lab:read") ? (
            <>
              <DirectoryEditor
                title="Labs"
                help="The labs the clinic sends work to. A lab with cases on record can be hidden, not deleted."
                item="lab"
                fields={[
                  {
                    key: "name",
                    label: "Name",
                    required: true,
                    placeholder: "Dental Art Lab",
                  },
                  {
                    key: "phone",
                    label: "Phone / WhatsApp",
                    placeholder: "+961 1 234 567",
                  },
                  { key: "email", label: "Email", placeholder: "cases@dentalartlab.com" },
                  {
                    key: "contact_person",
                    label: "Contact person",
                    placeholder: "Rami Khoury",
                  },
                  {
                    key: "turnaround_days",
                    label: "Days to deliver",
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
              <ListEditor list="lab-work-types" canEdit={settings} />
              <ListEditor list="lab-materials" canEdit={settings} />
            </>
          ) : (
            <NoAccess what="the labs" />
          ))}

        {tab === "outside" &&
          (can("specialists:read") ? (
            <DirectoryEditor
              title="Outside doctors"
              help="Specialists who treat the clinic's patients here or receive them: oral surgeons, endodontists, orthodontists… One with consultations on record can be hidden, not deleted."
              item="outside doctor"
              fields={[
                {
                  key: "name",
                  label: "Name",
                  required: true,
                  placeholder: "Dr. Rami Saad",
                },
                {
                  key: "specialty",
                  label: "Specialty",
                  required: true,
                  placeholder: "Oral surgeon",
                },
                { key: "phone", label: "Phone", placeholder: "+961 3 123 456" },
                {
                  key: "clinic_name",
                  label: "Their clinic",
                  placeholder: "Saad Oral Surgery",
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
            <NoAccess what="the outside doctors" />
          ))}

        {tab === "sources" &&
          (can("patients:read") ? (
            <ListEditor list="patient-sources" canEdit={settings} />
          ) : (
            <NoAccess what="the patient sources" />
          ))}

        {tab === "rooms" &&
          (can("rooms:read") ? (
            <RoomsEditor can={{ create: can("rooms:create"), edit: can("rooms:edit"), delete: can("rooms:delete") }} />
          ) : (
            <NoAccess what="the rooms" />
          ))}

        {tab === "assistants" && <AssistantsSection canRead={can("staff:read")} canCreate={can("staff:create")} />}
      </div>
    </SettingsSection>
  );
}

function NoAccess({ what }: { what: string }) {
  return (
    <p className="rounded-2xl border border-gray-200 bg-white px-5 py-4 text-sm text-gray-500">
      Your role cannot see {what}. An administrator can change that in Roles &amp; access.
    </p>
  );
}
