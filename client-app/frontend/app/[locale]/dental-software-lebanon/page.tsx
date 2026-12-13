import { SeoRoute } from "@/components/marketing/seo/SeoRoute";
import { pageMetadata } from "@/components/marketing/seo/metadata";
import type { Locale } from "@/lib/i18n/locale-routes";

/** /ar/dental-software-lebanon, /fr/dental-software-lebanon: the page for clinics in Lebanon, in Arabic and French. */
type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, "/dental-software-lebanon");
}

export default async function LocaleLebanonPage({ params }: Props) {
  return <SeoRoute language={(await params).locale} path="/dental-software-lebanon" />;
}
