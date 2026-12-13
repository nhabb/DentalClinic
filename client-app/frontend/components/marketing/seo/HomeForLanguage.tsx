import { LanguageScope } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locale-routes";
import { MarketingPage } from "../MarketingPage";
import { homeStructuredData } from "./metadata";

/** The home page in one language, with its structured data: / (English), /ar, /fr. */
export function HomeForLanguage({ language }: { language: Locale }) {
  return (
    <>
      <script
        type="application/ld+json"
        // A fixed object of our own: nothing a visitor typed ends up in it.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeStructuredData(language)).replace(/</g, "\\u003c") }}
      />
      <LanguageScope language={language} path="/">
        <MarketingPage />
      </LanguageScope>
    </>
  );
}
