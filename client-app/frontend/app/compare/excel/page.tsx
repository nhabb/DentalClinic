import { SeoRoute } from "@/components/marketing/seo/SeoRoute";
import { pageMetadata } from "@/components/marketing/seo/metadata";

/** /compare/excel: Basmaflow compared with paper and Excel, in English. */
export const metadata = pageMetadata("en", "/compare/excel");

export default function CompareExcelPage() {
  return <SeoRoute language="en" path="/compare/excel" />;
}
