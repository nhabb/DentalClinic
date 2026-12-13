import { LanguageScope } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locale-routes";
import type { PagePath } from "./paths";
import { SeoPage } from "./SeoPage";

/** A search page at its address in one language: the language comes from the address. */
export function SeoRoute({ language, path }: { language: Locale; path: PagePath }) {
  return (
    <LanguageScope language={language} path={path}>
      <SeoPage language={language} path={path} />
    </LanguageScope>
  );
}
