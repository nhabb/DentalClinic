import type { ClinicListPath, ToothEffect } from "@/lib/api/clinic-lists";

/*
 * The words of Settings -> Lists: the clinic's own lists, in one place, as
 * i18n keys for t(). Statuses are not here on purpose: they carry meaning in
 * the system.
 */

export const LISTS_TITLE = "settings.lists";
export const LISTS_SUBTITLE = "deskLists.subtitle";

export type ListsTab = "treatments" | "lab" | "outside" | "assistants" | "sources" | "rooms";

export const TAB_WORD: Record<ListsTab, string> = {
  treatments: "deskLists.tab.treatments",
  lab: "deskLists.tab.lab",
  outside: "plan.features.specialists",
  assistants: "deskLists.tab.assistants",
  sources: "deskLists.tab.sources",
  rooms: "nav.rooms",
};

/** Each list's words: its title and help, the add row's placeholder, and what is said about its items. */
export const LIST_WORDS: Record<
  ClinicListPath,
  { title: string; help: string; placeholder: string; loadFailed: string; add: string; newItem: string }
> = {
  procedures: {
    title: "deskLists.tab.treatments",
    help: "deskLists.procedures.help",
    placeholder: "deskLists.procedures.placeholder",
    loadFailed: "deskLists.procedures.loadFailed",
    add: "deskLists.procedures.add",
    newItem: "deskLists.procedures.newItem",
  },
  "lab-work-types": {
    title: "deskLists.labWorkTypes.title",
    help: "deskLists.labWorkTypes.help",
    placeholder: "deskLists.labWorkTypes.placeholder",
    loadFailed: "deskLists.labWorkTypes.loadFailed",
    add: "deskLists.labWorkTypes.add",
    newItem: "deskLists.labWorkTypes.newItem",
  },
  "lab-materials": {
    title: "inventory.materials",
    help: "deskLists.labMaterials.help",
    placeholder: "deskLists.labMaterials.placeholder",
    loadFailed: "deskLists.labMaterials.loadFailed",
    add: "deskLists.labMaterials.add",
    newItem: "deskLists.labMaterials.newItem",
  },
  "patient-sources": {
    title: "deskLists.sources.title",
    help: "deskLists.sources.help",
    placeholder: "deskLists.sources.placeholder",
    loadFailed: "deskLists.sources.loadFailed",
    add: "deskLists.sources.add",
    newItem: "deskLists.sources.newItem",
  },
};

export const TOOTH_EFFECT_WORD: Record<ToothEffect | "none", string> = {
  none: "deskLists.toothEffect.none",
  removes: "deskLists.toothEffect.removes",
  restores: "deskLists.toothEffect.restores",
};

export const TOOTH_EFFECT_HELP = "deskLists.toothEffectHelp";

export const HIDDEN_WORD = "deskLists.hidden";
export const HIDE_HELP = "deskLists.hideHelp";
