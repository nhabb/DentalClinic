import type { Locale } from "@/lib/i18n/locale-routes";
import type { PagePath } from "./paths";
import { EN } from "./content-en";
import { AR } from "./content-ar";
import { FR } from "./content-fr";

/*
 * The public pages written for search: one per feature, one for Lebanon and
 * one comparison. Each exists in English, Arabic and French at its own
 * address (localePath). The words live in content-<lang>.ts, one file per
 * language with the same shape; this file says which pages exist, which
 * picture each shows and which pages it links to.
 */

export type VisualKey = "calendar" | "chart" | "billing" | "whatsapp" | "lab" | "rooms" | "roles" | "mockup";

export { FEATURE_SLUGS, PAGE_PATHS, isPagePath } from "./paths";
export type { FeatureSlug, PagePath } from "./paths";

/** What one page says, in one language. */
export interface PageContent {
  /** The <title> (the layout adds "· Basmaflow") and the search snippet. */
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  h1: string;
  intro: string;
  points: { title: string; text: string }[];
  steps: { title: string; text: string }[];
  /** A comparison table: header row, then one row per subject. */
  table?: { head: [string, string, string]; rows: [string, string, string][] };
  faq: { q: string; a: string }[];
}

/** The words around the content, the same on every page. */
export interface Chrome {
  home: string;
  features: string;
  whatYouCan: string;
  howItWorks: string;
  sideBySide: string;
  questions: string;
  related: string;
  learnMore: string;
}

export interface LanguageContent {
  chrome: Chrome;
  pages: Record<PagePath, PageContent>;
}

export const CONTENT: Record<Locale, LanguageContent> = { en: EN, ar: AR, fr: FR };

export const PAGE_META: Record<PagePath, { visual: VisualKey; related: PagePath[] }> = {
  "/features/appointments": {
    visual: "calendar",
    related: ["/features/whatsapp-reminders", "/features/rooms", "/features/dental-chart"],
  },
  "/features/dental-chart": {
    visual: "chart",
    related: ["/features/billing", "/features/lab-cases", "/features/appointments"],
  },
  "/features/billing": {
    visual: "billing",
    related: ["/features/dental-chart", "/features/whatsapp-reminders", "/features/branches-and-roles"],
  },
  "/features/whatsapp-reminders": {
    visual: "whatsapp",
    related: ["/features/appointments", "/features/billing", "/dental-software-lebanon"],
  },
  "/features/lab-cases": {
    visual: "lab",
    related: ["/features/dental-chart", "/features/whatsapp-reminders", "/features/billing"],
  },
  "/features/rooms": {
    visual: "rooms",
    related: ["/features/appointments", "/features/branches-and-roles", "/features/dental-chart"],
  },
  "/features/branches-and-roles": {
    visual: "roles",
    related: ["/features/rooms", "/features/billing", "/compare/excel"],
  },
  "/dental-software-lebanon": {
    visual: "mockup",
    related: ["/features/whatsapp-reminders", "/features/billing", "/features/appointments"],
  },
  "/compare/excel": {
    visual: "mockup",
    related: ["/features/appointments", "/features/billing", "/features/whatsapp-reminders"],
  },
};
