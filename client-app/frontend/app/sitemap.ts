import type { MetadataRoute } from "next";

const SITE = "https://basmaflow.com";

/** The public pages search engines should list, the product page first. */
export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number, changeFrequency: "weekly" | "monthly" | "yearly") => ({
    url: `${SITE}${path}`,
    lastModified: new Date(),
    changeFrequency,
    priority,
  });
  return [
    page("", 1, "weekly"),
    page("/signup", 0.8, "monthly"),
    page("/login", 0.5, "monthly"),
    page("/terms-of-service", 0.3, "yearly"),
    page("/privacy-policy", 0.3, "yearly"),
    page("/refund-policy", 0.3, "yearly"),
    page("/cookie-policy", 0.2, "yearly"),
  ];
}
