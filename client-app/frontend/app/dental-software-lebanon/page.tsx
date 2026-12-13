import { SeoRoute } from "@/components/marketing/seo/SeoRoute";
import { pageMetadata } from "@/components/marketing/seo/metadata";

/** /dental-software-lebanon: the page for clinics in Lebanon, in English. */
export const metadata = pageMetadata("en", "/dental-software-lebanon");

export default function LebanonPage() {
  return <SeoRoute language="en" path="/dental-software-lebanon" />;
}
