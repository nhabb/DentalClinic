import { SeoRoute } from "@/components/marketing/seo/SeoRoute";
import { pageMetadata } from "@/components/marketing/seo/metadata";
import type { Locale } from "@/lib/i18n/locale-routes";

/** /ar/compare/excel, /fr/compare/excel: Basmaflow compared with paper and Excel, in Arabic and French. */
type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, "/compare/excel");
}

export default async function LocaleCompareExcelPage({ params }: Props) {
  return <SeoRoute language={(await params).locale} path="/compare/excel" />;
}
