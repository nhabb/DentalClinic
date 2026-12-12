import { json, request } from "./request";

/*
 * The clinic's own lists, edited in Settings -> Lists: its treatments, its
 * lab cases' work types and materials, and where its patients come from
 * (/api/clinic-lists). Reading a list needs the permission of the screens
 * that use it (records:read for treatments, lab:read for the lab lists,
 * patients:read for patient sources); changing one needs clinic:settings.
 *
 * Treatments are recorded by NAME (a rename applies from then on; past work
 * keeps the name it was recorded under), lab values and patient sources by KEY. An item already
 * used is hidden, never deleted. Statuses are not lists and stay fixed.
 */

export type ClinicListPath = "procedures" | "lab-work-types" | "lab-materials" | "patient-sources";

export type ToothEffect = "removes" | "restores";

export interface ListItem {
  id: string;
  key: string;
  label: string;
  /** Treatments only: what a done treatment does to the tooth on the chart. */
  tooth_effect: ToothEffect | null;
  sort_order: number;
  /** false = hidden: not offered for new work; past work keeps it. */
  is_active: boolean;
}

/** The built-in treatments: what a clinic's list starts as, and the fallback when it cannot be read. */
export const DEFAULT_TREATMENTS = [
  "Checkup",
  "X-Ray",
  "Teeth Cleaning",
  "Whitening",
  "Tooth Extraction",
  "Root Canal",
  "Filling",
  "Crown",
  "Bridge",
  "Implant",
  "Orthodontic",
  "Veneers",
  "Gum Treatment",
  "Fluoride Treatment",
];

const base = (list: ClinicListPath) => `/api/clinic-lists/${list}`;

export const fetchList = (list: ClinicListPath, includeHidden = false) =>
  request<ListItem[]>(`${base(list)}${includeHidden ? "?include_hidden=true" : ""}`);

export const addListItem = (list: ClinicListPath, body: { label: string; tooth_effect?: ToothEffect | null }) =>
  request<ListItem>(base(list), json("POST", body));

export const updateListItem = (
  list: ClinicListPath,
  id: string,
  body: { label?: string; is_active?: boolean; tooth_effect?: ToothEffect | null },
) => request<ListItem>(`${base(list)}/${id}`, json("PATCH", body));

export const reorderList = (list: ClinicListPath, ids: string[]) =>
  request<ListItem[]>(`${base(list)}/order`, json("PUT", { ids: ids.map(Number) }));

export const deleteListItem = (list: ClinicListPath, id: string) =>
  request<{ removed: true }>(`${base(list)}/${id}`, json("DELETE"));
