/*
 * The addresses of the pages written for search, without their words, so
 * menus and footers can link to them without loading every page's text.
 */
export const FEATURE_SLUGS = [
  "appointments",
  "dental-chart",
  "billing",
  "whatsapp-reminders",
  "lab-cases",
  "rooms",
  "branches-and-roles",
] as const;
export type FeatureSlug = (typeof FEATURE_SLUGS)[number];

export const PAGE_PATHS = [
  ...FEATURE_SLUGS.map((slug) => `/features/${slug}` as const),
  "/dental-software-lebanon",
  "/compare/excel",
] as const;
export type PagePath = (typeof PAGE_PATHS)[number];

export function isPagePath(path: string): path is PagePath {
  return (PAGE_PATHS as readonly string[]).includes(path);
}
