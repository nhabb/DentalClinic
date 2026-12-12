import type { MetadataRoute } from "next";

/**
 * What search engines may read: the public product pages, never the apps
 * behind a sign-in, the API or one-time links. The dev sites send their own
 * "noindex" header from nginx, so this file only matters on basmaflow.com.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/superadmin",
        "/patient-dashboard",
        "/patient-info",
        "/medical-records",
        "/book-appointment",
        "/complete-profile",
        "/set-password",
        "/auth/",
        "/api/",
      ],
    },
    sitemap: "https://basmaflow.com/sitemap.xml",
    host: "https://basmaflow.com",
  };
}
