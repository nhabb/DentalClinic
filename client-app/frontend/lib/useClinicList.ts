"use client";

import { useEffect, useMemo, useState } from "react";
import { DEFAULT_TREATMENTS, fetchList, type ClinicListPath, type ListItem } from "@/lib/api/clinic-lists";

/*
 * The clinic's lists as the screens that pick from them see them, in the
 * clinic's order, read once per page load and shared by every component that
 * asks. The Lists page calls `invalidateClinicList` after an edit so the next
 * reader gets the new list.
 */

const cache = new Map<string, Promise<ListItem[]>>();

function load(list: ClinicListPath, includeHidden: boolean): Promise<ListItem[]> {
  const key = `${list}:${includeHidden}`;
  let pending = cache.get(key);
  if (!pending) {
    pending = fetchList(list, includeHidden).catch((err) => {
      cache.delete(key); // a failed read is tried again next time
      throw err;
    });
    cache.set(key, pending);
  }
  return pending;
}

export function invalidateClinicList(list: ClinicListPath) {
  cache.delete(`${list}:true`);
  cache.delete(`${list}:false`);
}

/**
 * A list's items; null while loading or when it could not be read. Hidden
 * items only with `includeHidden`: what an existing record shows, not what a
 * form offers.
 */
export function useClinicList(
  list: ClinicListPath,
  { includeHidden = false, enabled = true }: { includeHidden?: boolean; enabled?: boolean } = {},
): ListItem[] | null {
  const [items, setItems] = useState<ListItem[] | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    load(list, includeHidden)
      .then((rows) => alive && setItems(rows))
      .catch(() => alive && setItems(null));
    return () => {
      alive = false;
    };
  }, [list, includeHidden, enabled]);
  return items;
}

/**
 * The treatment names offered for new work. Until the clinic's list arrives,
 * and if it cannot be read, the built-in names, so a form is never empty.
 */
export function useTreatmentNames(): string[] {
  const items = useClinicList("procedures");
  return useMemo(() => (items?.length ? items.map((i) => i.label) : DEFAULT_TREATMENTS), [items]);
}

/**
 * A list recorded by key (lab values, patient sources): its labels by key, for showing a stored key in words. Until the
 * list arrives, or for a key no longer listed, the key itself, readable
 * ("full_metal" -> "Full metal").
 */
export function labelsByKey(items: ListItem[] | null): (key: string | null | undefined) => string {
  const map = new Map((items ?? []).map((i) => [i.key, i.label]));
  const readable = (key: string) => key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, " ");
  return (key) => (key ? (map.get(key) ?? readable(key)) : "");
}
