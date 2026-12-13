import { PREFIXED_LOCALES } from "@/lib/i18n/locale-routes";

/*
 * Everything under /ar and /fr. Only those two languages exist here: any other
 * first segment answers 404 for this page and every page below it, and all of
 * them are built ahead of time in both languages.
 */
export const dynamicParams = false;
export function generateStaticParams() {
  return PREFIXED_LOCALES.map((locale) => ({ locale }));
}

export default function LocaleLayout({ children }: { children: React.ReactNode }) {
  return children;
}
