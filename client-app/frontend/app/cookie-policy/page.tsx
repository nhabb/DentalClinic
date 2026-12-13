"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n";
import { openCookieSettings } from "@/lib/consent";
import { Wordmark } from "@/components/brand/BrandMark";
import { arabicFont } from "@/components/marketing/fonts";

/**
 * Everything this site stores in the browser. Keep the table in step with the
 * code: a new cookie or storage key needs a row here (and, if it is not
 * essential, a consent check through lib/consent.ts before it is set).
 */
const ITEMS: { name: string; key: string; kind: "cookie" | "local" | "session" }[] = [
  { name: "bs_session", key: "session", kind: "cookie" },
  { name: "bs_csrf", key: "csrf", kind: "cookie" },
  { name: "bs_cookie_consent", key: "consent", kind: "cookie" },
  { name: "sb-…-auth-token", key: "supabase", kind: "local" },
  { name: "language", key: "language", kind: "local" },
  { name: "patientsView", key: "view", kind: "local" },
  { name: "userRole, userId, adminUser…", key: "hints", kind: "session" },
];

export default function CookiePolicyPage() {
  const { t } = useTranslation();

  const sections = [1, 2, 3, 4, 5].map((n) => ({
    title: t(`cookiePolicy.s${n}Title`),
    body: t(`cookiePolicy.s${n}Body`),
  }));

  return (
    // Drawn like the other legal pages (components/legal/LegalPage.tsx).
    <div className={`marketing min-h-screen bg-white text-ink-900 ${arabicFont.variable}`}>
      <header className="sticky top-0 z-10 border-b border-ink-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="Basmaflow">
            <Wordmark tone="dark" />
          </Link>
          <Link href="/" className="text-sm font-medium text-ink-600 transition-colors hover:text-ink-950">
            {t("legal.backHome")}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="font-display text-4xl font-normal tracking-tight text-ink-950 sm:text-5xl">{t("cookiePolicy.title")}</h1>
        <p className="mt-3 text-sm text-ink-500">{t("cookiePolicy.lastUpdated")}</p>
        <p className="mt-8 text-[17px] leading-relaxed text-ink-700">{t("cookiePolicy.intro")}</p>

        <div className="mt-10">
          {sections.slice(0, 2).map((section) => (
            <Section key={section.title} {...section} />
          ))}

          {/* What is stored, one row per item */}
          <section className="border-t border-ink-200 py-7">
            <h2 className="text-lg font-semibold text-ink-950">{t("cookiePolicy.tableTitle")}</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-b border-ink-200 text-ink-500">
                    <th scope="col" className="py-2 pe-4 text-start font-medium">{t("cookiePolicy.colName")}</th>
                    <th scope="col" className="py-2 pe-4 text-start font-medium">{t("cookiePolicy.colPurpose")}</th>
                    <th scope="col" className="py-2 pe-4 text-start font-medium">{t("cookiePolicy.colType")}</th>
                    <th scope="col" className="py-2 text-start font-medium">{t("cookiePolicy.colDuration")}</th>
                  </tr>
                </thead>
                <tbody>
                  {ITEMS.map((item) => (
                    <tr key={item.key} className="border-b border-ink-100 align-top">
                      <td className="whitespace-nowrap py-3 pe-4 font-mono text-xs text-ink-900">{item.name}</td>
                      <td className="py-3 pe-4 text-ink-700">{t(`cookiePolicy.items.${item.key}.purpose`)}</td>
                      <td className="whitespace-nowrap py-3 pe-4 text-ink-700">{t(`cookiePolicy.kind.${item.kind}`)}</td>
                      <td className="py-3 text-ink-700">{t(`cookiePolicy.items.${item.key}.duration`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {sections.slice(2).map((section) => (
            <Section key={section.title} {...section} />
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-4 rounded-lg border border-ink-200 p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-ink-700">{t("cookiePolicy.changeChoice")}</p>
          <button
            type="button"
            onClick={openCookieSettings}
            className="shrink-0 rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
          >
            {t("cookies.settingsLink")}
          </button>
        </div>

        <div className="mt-6 rounded-lg bg-ink-50 p-6 sm:p-7">
          <h2 className="text-base font-semibold text-ink-950">{t("legal.contactTitle")}</h2>
          <p className="mt-2 leading-relaxed text-ink-700">{t("cookiePolicy.contactBody")}</p>
        </div>

        <nav aria-label={t("marketing.footer.legal")} className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t border-ink-200 pt-8 text-sm">
          {[
            { href: "/terms-of-service", key: "legal.terms" },
            { href: "/privacy-policy", key: "legal.privacy" },
            { href: "/refund-policy", key: "legal.refunds" },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="text-ink-600 underline-offset-4 transition-colors hover:text-ink-950 hover:underline">
              {t(l.key)}
            </Link>
          ))}
        </nav>
      </main>
    </div>
  );
}

function Section({ title, body }: { title: string; body: string }) {
  return (
    <section className="border-t border-ink-200 py-7">
      <h2 className="text-lg font-semibold text-ink-950">{title}</h2>
      <p className="mt-3 leading-relaxed text-ink-700">{body}</p>
    </section>
  );
}
