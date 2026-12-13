"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n";
import { BrandMark } from "@/components/brand/BrandMark";
import { CONTACT } from "@/components/marketing/site";
import { EmailMenu } from "@/components/ui/EmailMenu";
import { arabicFont } from "@/components/marketing/fonts";

/** The legal pages, linked from each one's footer. */
const LEGAL_LINKS = [
  { href: "/terms-of-service", key: "legal.terms" },
  { href: "/privacy-policy", key: "legal.privacy" },
  { href: "/refund-policy", key: "legal.refunds" },
  { href: "/cookie-policy", key: "legal.cookies" },
];

/**
 * One legal page (terms, privacy, refunds): the title, the date it was last
 * changed, an introduction, numbered sections and a contact block, all read
 * from `<namespace>.*` in the translations: `s1Title`/`s1Body` up to
 * `s<sections>Title`/`s<sections>Body`. A body may hold several paragraphs,
 * separated by a blank line.
 */
export function LegalPage({ namespace, sections, path }: { namespace: string; sections: number; path: string }) {
  const { t } = useTranslation();
  const k = (key: string) => t(`${namespace}.${key}`);

  return (
    // `marketing` + the font variable give the Arabic text the landing page's Arabic font (globals.css).
    <div className={`marketing min-h-screen bg-ink-50/60 ${arabicFont.variable}`}>
      <header className="sticky top-0 z-10 border-b border-ink-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <BrandMark className="h-8 w-8" />
            <span className="font-display text-lg font-semibold tracking-tight text-ink-900">
              Basma<span className="text-leaf-500">flow</span>
            </span>
          </Link>
          <Link href="/" className="text-sm font-medium text-brand-700 transition-colors hover:text-brand-500">
            {t("legal.backHome")}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="font-display text-4xl font-medium tracking-tight text-ink-950 sm:text-5xl">{k("title")}</h1>
        <p className="mt-3 text-sm text-ink-500">{k("lastUpdated")}</p>
        <p className="mt-8 text-[17px] leading-relaxed text-ink-700">{k("intro")}</p>

        <div className="mt-10 divide-y divide-ink-200 rounded-2xl bg-white px-6 ring-1 ring-ink-200 sm:px-8">
          {Array.from({ length: sections }, (_, i) => i + 1).map((n) => (
            <section key={n} className="py-7">
              <h2 className="text-lg font-semibold text-ink-900">{k(`s${n}Title`)}</h2>
              {k(`s${n}Body`)
                .split("\n\n")
                .map((paragraph, i) => (
                  <p key={i} className="mt-3 leading-relaxed text-ink-600">
                    {paragraph}
                  </p>
                ))}
            </section>
          ))}
        </div>

        <div className="mt-8 rounded-2xl bg-ink-950 p-6 text-white sm:p-8">
          <h2 className="text-lg font-semibold">{t("legal.contactTitle")}</h2>
          <p className="mt-2 leading-relaxed text-white/75">
            {t("legal.contactBody")}{" "}
            <EmailMenu to={CONTACT.email} className="font-semibold text-white underline-offset-4 hover:underline">
              {CONTACT.email}
            </EmailMenu>
          </p>
        </div>

        <nav aria-label={t("marketing.footer.legal")} className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t border-ink-200 pt-8 text-sm">
          {LEGAL_LINKS.filter((l) => l.href !== path).map((l) => (
            <Link key={l.href} href={l.href} className="text-ink-500 transition-colors hover:text-brand-700">
              {t(l.key)}
            </Link>
          ))}
        </nav>
      </main>
    </div>
  );
}
