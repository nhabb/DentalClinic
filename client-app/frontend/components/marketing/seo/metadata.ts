import type { Metadata } from "next";
import { CONTACT } from "../site";
import { languageAlternates, localePath, OG_LOCALE, SITE_URL, type Locale } from "@/lib/i18n/locale-routes";
import { CONTENT, type PagePath } from "./pages";

/*
 * What search engines and link previews read about each public page, per
 * language: the title and snippet, the page's own address (canonical) and its
 * addresses in the other languages (hreflang), so Google shows the Arabic page
 * to Arabic searchers and treats the three as one page in three languages.
 */

const HOME: Record<Locale, { title: string; description: string; ogTitle: string }> = {
  en: {
    title: "Basmaflow · Dental clinic software: appointments, charts, billing, WhatsApp reminders",
    description:
      "Basmaflow runs your dental clinic in one place: calendar, dental chart, quotes, invoices and payments, WhatsApp and email reminders, a rooms board and lab cases. In Arabic, English and French.",
    ogTitle: "Basmaflow · Dental clinic software: appointments, charts, invoices, WhatsApp reminders",
  },
  ar: {
    title: "Basmaflow · برنامج إدارة عيادات الأسنان: مواعيد، مخطط أسنان، فواتير، تذكيرات واتساب",
    description:
      "يدير Basmaflow عيادة أسنانك في مكان واحد: التقويم، مخطط الأسنان، عروض الأسعار والفواتير والدفعات، تذكيرات واتساب والبريد الإلكتروني، لوحة الغرف وحالات المختبر. بالعربية والإنجليزية والفرنسية.",
    ogTitle: "Basmaflow · برنامج لعيادات الأسنان: مواعيد، مخطط أسنان، فواتير، تذكيرات واتساب",
  },
  fr: {
    title: "Basmaflow · Logiciel de gestion de cabinet dentaire : rendez-vous, schéma dentaire, facturation, rappels WhatsApp",
    description:
      "Basmaflow gère votre cabinet dentaire au même endroit : agenda, schéma dentaire, devis, factures et paiements, rappels WhatsApp et e-mail, tableau des salles et cas de laboratoire. En arabe, anglais et français.",
    ogTitle: "Basmaflow · Logiciel de cabinet dentaire : rendez-vous, schéma dentaire, factures, rappels WhatsApp",
  },
};

export function homeMetadata(language: Locale): Metadata {
  const home = HOME[language];
  const url = localePath(language, "/");
  return {
    // Absolute: the home page carries the full name, not the "· Basmaflow" template.
    title: { absolute: home.title },
    description: home.description,
    alternates: { canonical: url, languages: languageAlternates("/") },
    openGraph: { title: home.ogTitle, description: home.description, url, siteName: "Basmaflow", type: "website", locale: OG_LOCALE[language] },
  };
}

export function pageMetadata(language: Locale, path: PagePath): Metadata {
  const page = CONTENT[language].pages[path];
  const url = localePath(language, path);
  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      title: `${page.metaTitle} · Basmaflow`,
      description: page.metaDescription,
      url,
      siteName: "Basmaflow",
      type: "website",
      locale: OG_LOCALE[language],
    },
  };
}

/**
 * Structured data for the home page in every language: Basmaflow the company
 * (logo, contact) and the web application it makes, so a search for the name
 * shows the right site, logo and description.
 */
export function homeStructuredData(language: Locale) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Basmaflow",
        url: SITE_URL,
        // Google takes a raster logo only (at least 112 px); the SVG is ignored there.
        logo: `${SITE_URL}/icon1.png`,
        email: CONTACT.email,
        contactPoint: [
          { "@type": "ContactPoint", contactType: "customer support", email: CONTACT.supportEmail, availableLanguage: ["English", "Arabic", "French"] },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "Basmaflow",
        url: SITE_URL,
        publisher: { "@id": `${SITE_URL}/#organization` },
        inLanguage: ["en", "ar", "fr"],
      },
      {
        "@type": "SoftwareApplication",
        name: "Basmaflow",
        url: `${SITE_URL}${localePath(language, "/")}`,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "Dental practice management software",
        operatingSystem: "Web browser",
        description: HOME[language].description,
        inLanguage: language,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
    ],
  };
}
