/*
 * Public pages exist once per language at their own address: English with no
 * prefix (/features/appointments), Arabic and French under /ar and /fr
 * (/ar/features/appointments). Search engines index each one and are told
 * they are translations of each other (hreflang). Everything else in the app
 * (sign-in, the staff and patient apps) keeps one address and the saved
 * language.
 */

export const LOCALES = ["en", "ar", "fr"] as const;
export type Locale = (typeof LOCALES)[number];

/** The prefixed languages: the [locale] route segment accepts these only. */
export const PREFIXED_LOCALES = ["ar", "fr"] as const;

export const SITE_URL = "https://basmaflow.com";

/** The address of a public page in a language; `path` is the English one ("/" for home). */
export function localePath(language: Locale, path: string): string {
  if (language === "en") return path;
  return path === "/" ? `/${language}` : `/${language}${path}`;
}

/** The language and the English path of an address: "/ar/features/x" -> ar, "/features/x". */
export function splitLocale(pathname: string): { language: Locale; path: string } {
  const match = /^\/(ar|fr)(\/.*)?$/.exec(pathname);
  if (!match) return { language: "en", path: pathname || "/" };
  return { language: match[1] as Locale, path: match[2] || "/" };
}

/** hreflang alternates for a public page: each language's address, English as the default. */
export function languageAlternates(path: string): Record<string, string> {
  return {
    en: localePath("en", path),
    ar: localePath("ar", path),
    fr: localePath("fr", path),
    "x-default": localePath("en", path),
  };
}

/** Open Graph locale names. */
export const OG_LOCALE: Record<Locale, string> = { en: "en_US", ar: "ar_LB", fr: "fr_FR" };
