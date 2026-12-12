"use client";

import { useEffect } from "react";
import { safeStorage } from "@/lib/browser-compat";
import { json, request } from "@/lib/api/request";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { PREFERENCES_KEY } from "@/lib/preferences-early";

export { PREFERENCES_KEY };

/*
 * A staff member's own look of the app: light, dark or as the computer is
 * set, and an accent colour. Saved on their account (/api/me/preferences), so
 * it follows them to any computer, and kept in this browser too, so a page
 * opens in the right colours before the account answers (the inline script
 * in app/layout.tsx). Only the staff app (/admin) wears it.
 *
 * The colours themselves are CSS: html.dark and html[data-accent] swap the
 * palette in app/globals.css ("Preferences").
 */

export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];

export const ACCENTS = ["blue", "indigo", "violet", "rose", "graphite"] as const;
export type Accent = (typeof ACCENTS)[number];

export interface Preferences {
  theme: Theme;
  accent: Accent;
}

export const DEFAULT_PREFERENCES: Preferences = { theme: "light", accent: "blue" };

/** The swatch each accent shows in the picker (its 600 shade). */
export const ACCENT_SWATCH: Record<Accent, string> = {
  blue: "#2563eb",
  indigo: "#4f46e5",
  violet: "#7c3aed",
  rose: "#e11d48",
  graphite: "#475569",
};

/** Anything stored or sent back, held to the known values. */
export function cleanPreferences(raw: unknown): Preferences {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    theme: THEMES.includes(r.theme as Theme) ? (r.theme as Theme) : DEFAULT_PREFERENCES.theme,
    accent: ACCENTS.includes(r.accent as Accent) ? (r.accent as Accent) : DEFAULT_PREFERENCES.accent,
  };
}

export function storedPreferences(): Preferences {
  try {
    return cleanPreferences(JSON.parse(safeStorage.getItem(PREFERENCES_KEY) ?? "{}"));
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function store(prefs: Preferences) {
  try {
    safeStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
  } catch {
    // A browser that keeps nothing still shows the choice until it reloads.
  }
}

const systemIsDark = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches === true;

/** Dresses the page: html.dark for a dark reading, data-accent for any accent but blue. */
export function applyPreferences(prefs: Preferences) {
  const html = document.documentElement;
  const dark = prefs.theme === "dark" || (prefs.theme === "system" && systemIsDark());
  html.classList.toggle("dark", dark);
  if (prefs.accent === "blue") html.removeAttribute("data-accent");
  else html.setAttribute("data-accent", prefs.accent);
}

/** Back to the app as designed: for pages outside the staff app. */
export function clearPreferences() {
  const html = document.documentElement;
  html.classList.remove("dark");
  html.removeAttribute("data-accent");
}

export const fetchPreferences = async () => cleanPreferences(await request<unknown>(ENDPOINTS.ME.PREFERENCES));

/**
 * Said in this tab when a look is saved: the browser's storage event only
 * reaches other tabs, and the layout must follow the new choice (its copy
 * decides what a light/dark switch of the computer shows).
 */
const SAVED_EVENT = "bs-preferences-saved";

function announce(prefs: Preferences) {
  window.dispatchEvent(new CustomEvent<Preferences>(SAVED_EVENT, { detail: prefs }));
}

/** Saves a change on the account and in this browser, and shows it at once. */
export async function savePreferences(next: Preferences): Promise<Preferences> {
  applyPreferences(next);
  store(next);
  announce(next);
  const saved = cleanPreferences(await request<unknown>(ENDPOINTS.ME.PREFERENCES, json("PUT", next)));
  store(saved);
  announce(saved);
  return saved;
}

/**
 * For the staff app's layout: wears the saved look while mounted, takes the
 * account's copy when it arrives, follows the computer's setting on "system",
 * and leaves the page as designed when the staff app is left.
 */
export function useStaffPreferences(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let prefs = storedPreferences();
    applyPreferences(prefs);
    let alive = true;
    fetchPreferences()
      .then((fromAccount) => {
        if (!alive) return;
        prefs = fromAccount;
        store(prefs);
        applyPreferences(prefs);
      })
      .catch(() => {});
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const follow = () => prefs.theme === "system" && applyPreferences(prefs);
    media?.addEventListener?.("change", follow);
    // A change saved in another tab.
    const onStorage = (e: StorageEvent) => {
      if (e.key === PREFERENCES_KEY) {
        prefs = storedPreferences();
        applyPreferences(prefs);
      }
    };
    window.addEventListener("storage", onStorage);
    // A change saved in this tab (the Appearance page).
    const onSaved = (e: Event) => {
      prefs = (e as CustomEvent<Preferences>).detail;
    };
    window.addEventListener(SAVED_EVENT, onSaved);
    return () => {
      alive = false;
      media?.removeEventListener?.("change", follow);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(SAVED_EVENT, onSaved);
      clearPreferences();
    };
  }, [enabled]);
}
