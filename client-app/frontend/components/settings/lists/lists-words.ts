import type { ClinicListPath, ToothEffect } from "@/lib/api/clinic-lists";

/*
 * The words of Settings -> Lists: the clinic's own lists, in one place.
 * Statuses are not here on purpose: they carry meaning in the system.
 */

export const LISTS_TITLE = "Lists";
export const LISTS_SUBTITLE =
  "Everything the clinic picks from: treatments, labs and what they make, outside doctors, assistants, where patients come from and the rooms.";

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
    help: "What the dental plan records and the quote, invoices and reminders name. A new name applies from now on; past work keeps the name it was recorded with. A treatment already used can be hidden, not deleted.",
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
    help: "Asked on each patient file: how did they find the clinic? Instagram, TikTok, word of mouth, the website, an AI assistant… The patient list can be filtered by it. A source already on a patient file can be hidden, not deleted.",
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
