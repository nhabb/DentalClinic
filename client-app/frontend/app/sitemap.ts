import type { MetadataRoute } from "next";
import { PAGE_PATHS } from "@/components/marketing/seo/paths";
import { LOCALES, localePath, SITE_URL } from "@/lib/i18n/locale-routes";

type Frequency = "weekly" | "monthly" | "yearly";

/** A page that exists in every language: one entry per language, each naming the others. */
function inEveryLanguage(path: string, priority: number, changeFrequency: Frequency): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}${localePath(l, path)}`]));
  return LOCALES.map((language) => ({
    url: `${SITE_URL}${localePath(language, path)}`,
    lastModified: new Date(),
    changeFrequency,
    priority,
    alternates: { languages },
  }));
}

/** A page with one address (its language follows the visitor's choice). */
function single(path: string, priority: number, changeFrequency: Frequency) {
  return { url: `${SITE_URL}${path}`, lastModified: new Date(), changeFrequency, priority };
}

/** The public pages search engines should list: the product pages in three languages first. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...inEveryLanguage("/", 1, "weekly"),
    ...PAGE_PATHS.flatMap((path) => inEveryLanguage(path, 0.8, "monthly")),
    single("/signup", 0.7, "monthly"),
    single("/login", 0.4, "monthly"),
    single("/terms-of-service", 0.3, "yearly"),
    single("/privacy-policy", 0.3, "yearly"),
    single("/refund-policy", 0.3, "yearly"),
    single("/cookie-policy", 0.2, "yearly"),
  ];
}
