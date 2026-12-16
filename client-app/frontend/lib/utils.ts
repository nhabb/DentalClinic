import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const BEIRUT_TZ = "Asia/Beirut";

/**
 * The locale dates and times are shown in: the page's language, which the
 * i18n provider sets on <html lang> (English on the server, before it runs).
 * The same choice as the dashboard: Lebanese Arabic, French, US English.
 */
export function pageLocale(language?: string): string {
  const lang = language ?? (typeof document !== "undefined" ? document.documentElement.lang : "en");
  return lang === "ar" ? "ar-LB" : lang === "fr" ? "fr-FR" : "en-US";
}

/**
 * Display a date string safely in the Asia/Beirut timezone, in the page's
 * language. Handles date-only strings (YYYY-MM-DD) by treating them as local
 * calendar dates (no UTC shift), and datetime strings by converting to Beirut time.
 */
export function formatDateBeirut(value: string | Date | null | undefined, language?: string): string {
  if (!value) return "—";
  const str = typeof value === "string" ? value : value.toISOString();
  const locale = pageLocale(language);
  // Date-only: interpret as calendar date, no timezone shift
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric" });
  }
  // Datetime: display in Beirut TZ
  return new Date(str).toLocaleDateString(locale, { timeZone: BEIRUT_TZ, year: "numeric", month: "short", day: "numeric" });
}

export function formatTimeBeirut(value: string | Date | null | undefined, language?: string): string {
  if (!value) return "";
  const str = typeof value === "string" ? value : value.toISOString();
  return new Date(str).toLocaleTimeString(pageLocale(language), { timeZone: BEIRUT_TZ, hour: "2-digit", minute: "2-digit" });
}
