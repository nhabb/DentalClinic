import { SeoRoute } from "@/components/marketing/seo/SeoRoute";
import { pageMetadata } from "@/components/marketing/seo/metadata";
import { FEATURE_SLUGS, type FeatureSlug } from "@/components/marketing/seo/paths";
import type { Locale } from "@/lib/i18n/locale-routes";

/** /ar/features/<slug>, /fr/features/<slug>: one page per feature, in Arabic and French. */
export const dynamicParams = false;
export function generateStaticParams() {
  return FEATURE_SLUGS.map((slug) => ({ slug }));
}

type Props = { params: Promise<{ locale: Locale; slug: FeatureSlug }> };

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  return pageMetadata(locale, `/features/${slug}`);
}

export default async function LocaleFeaturePage({ params }: Props) {
  const { locale, slug } = await params;
  return <SeoRoute language={locale} path={`/features/${slug}`} />;
}
