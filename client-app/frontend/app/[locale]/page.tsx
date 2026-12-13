import { HomeForLanguage } from "@/components/marketing/seo/HomeForLanguage";
import { homeMetadata } from "@/components/marketing/seo/metadata";
import type { Locale } from "@/lib/i18n/locale-routes";

/** /ar and /fr: the home page in Arabic and French (which languages exist: [locale]/layout.tsx). */
type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props) {
  return homeMetadata((await params).locale);
}

export default async function LocaleHome({ params }: Props) {
  return <HomeForLanguage language={(await params).locale} />;
}
