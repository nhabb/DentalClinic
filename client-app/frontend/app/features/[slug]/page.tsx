import { SeoRoute } from "@/components/marketing/seo/SeoRoute";
import { pageMetadata } from "@/components/marketing/seo/metadata";
import { FEATURE_SLUGS, type FeatureSlug } from "@/components/marketing/seo/paths";

/** /features/<slug>: one page per feature, in English. */
export const dynamicParams = false;
export function generateStaticParams() {
  return FEATURE_SLUGS.map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: FeatureSlug }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata("en", `/features/${(await params).slug}`);
}

export default async function FeaturePage({ params }: Props) {
  return <SeoRoute language="en" path={`/features/${(await params).slug}`} />;
}
