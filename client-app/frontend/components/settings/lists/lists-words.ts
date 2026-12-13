import type { ClinicListPath, ToothEffect } from "@/lib/api/clinic-lists";

/*
 * The words of Settings -> Lists: the clinic's own lists, in one place.
 * Statuses are not here on purpose: they carry meaning in the system.
 */

export const LISTS_TITLE = "Lists";
export const LISTS_SUBTITLE =
  "What the clinic picks from: treatments, labs, outside doctors, patient sources, rooms and assistants.";

export type ListsTab = "treatments" | "lab" | "outside" | "assistants" | "sources" | "rooms";

export const TAB_WORD: Record<ListsTab, string> = {
  treatments: "Treatments",
  lab: "Lab",
  outside: "Outside doctors",
  assistants: "Assistants",
  sources: "Patient sources",
  rooms: "Rooms",
};

export const LIST_WORDS: Record<ClinicListPath, { title: string; help: string; item: string; placeholder: string }> = {
  procedures: {
    title: "Treatments",
    help: "Named in the dental plan, quotes, invoices and reminders. A rename applies from now on; past work keeps its name.",
    item: "treatment",
    placeholder: "e.g. Surgical Extraction",
  },
  "lab-work-types": {
    title: "What the lab makes",
    help: "The kinds of work a lab case can be: crowns, bridges, dentures…",
    item: "work type",
    placeholder: "e.g. Night guard",
  },
  "lab-materials": {
    title: "Materials",
    help: "What a lab case's piece is made of.",
    item: "material",
    placeholder: "e.g. PEEK",
  },
  "patient-sources": {
    title: "Where patients come from",
    help: "How patients found the clinic, asked on each patient file. The patient list can be filtered by it.",
    item: "source",
    placeholder: "e.g. Snapchat",
  },
};

export const TOOTH_EFFECT_WORD: Record<ToothEffect | "none", string> = {
  none: "No change to the tooth",
  removes: "Removes the tooth",
  restores: "Restores a missing tooth",
};

export const TOOTH_EFFECT_HELP =
  "What the dental plan shows once the treatment is done: an extraction marks the tooth missing, an implant or a bridge fills a missing one.";

export const HIDDEN_WORD = "Hidden";
export const HIDE_HELP = "Hidden items are not offered for new work; records that used them keep them.";
