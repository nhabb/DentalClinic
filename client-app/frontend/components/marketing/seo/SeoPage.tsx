"use client";

import Link from "next/link";
import type { ComponentType } from "react";
import { ArrowRight, ChevronDown, ChevronRight, Shield } from "lucide-react";
import { localePath, SITE_URL, type Locale } from "@/lib/i18n/locale-routes";
import { useTranslation } from "@/lib/i18n";
import { arabicFont } from "../fonts";
import { MarketingNav } from "../MarketingNav";
import { MarketingFooter } from "../MarketingFooter";
import { FinalCta } from "../FinalCta";
import { DemoLink, TrialButton } from "../CtaButtons";
import { ProductMockup } from "../ProductMockup";
import { BillingVisual, CalendarVisual, ChartVisual, LabVisual, RoomsVisual, WhatsAppVisual } from "../FeatureVisuals";
import { CONTENT, PAGE_META, type PagePath, type VisualKey } from "./pages";
import { PAGE_LABELS } from "./labels";

/** Roles and how much each may do: drawn for the branches page (made-up, like the other drawings). */
function RolesVisual() {
  const { t } = useTranslation();
  const roles: [string, number][] = [
    ["roleAdmin", 5],
    ["roleDentist", 4],
    ["roleSecretary", 3],
    ["roleAssistant", 2],
  ];
  return (
    <div aria-hidden className="flex h-full w-full flex-col justify-center gap-2.5 overflow-hidden rounded-lg border border-ink-200 bg-ink-50 p-5">
      {roles.map(([key, allowed]) => (
        <div key={key} className="flex items-center gap-3 rounded-md border border-ink-200 bg-white px-4 py-2.5">
          <Shield className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />
          <span className="w-28 truncate text-sm font-semibold text-ink-800">{t(`marketing.visual.${key}`)}</span>
          <span className="flex flex-1 gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={`h-2 flex-1 rounded-full ${i < allowed ? "bg-brand-500" : "bg-ink-200"}`} />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

const VISUALS: Record<VisualKey, ComponentType> = {
  calendar: CalendarVisual,
  chart: ChartVisual,
  billing: BillingVisual,
  whatsapp: WhatsAppVisual,
  lab: LabVisual,
  rooms: RoomsVisual,
  roles: RolesVisual,
  mockup: ProductMockup,
};

/** Breadcrumbs and questions as structured data, so search results can show them. */
function structuredData(language: Locale, path: PagePath) {
  const { chrome, pages } = CONTENT[language];
  const page = pages[path];
  const url = (p: string) => `${SITE_URL}${localePath(language, p)}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: chrome.home, item: url("/") },
          { "@type": "ListItem", position: 2, name: PAGE_LABELS[language][path], item: url(path) },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: page.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };
}

/**
 * One page written for search (a feature, Lebanon, the Excel comparison), in
 * one language: the page's own words from content-<lang>.ts around the
 * website's navigation, picture, call to action and footer. Rendered on the
 * server in its language, so search engines read it as it is.
 */
export function SeoPage({ language, path }: { language: Locale; path: PagePath }) {
  const { chrome, pages } = CONTENT[language];
  const page = pages[path];
  const meta = PAGE_META[path];
  const Visual = VISUALS[meta.visual];
  const home = localePath(language, "/");
  const wholeApp = meta.visual === "mockup";
  const sectionTitle = "font-display text-3xl font-normal tracking-tight text-ink-950 sm:text-[2.25rem]";

  return (
    <div className={`marketing min-h-screen bg-white text-ink-900 ${arabicFont.variable}`}>
      <script
        type="application/ld+json"
        // Our own fixed words only; nothing a visitor typed.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(language, path)).replace(/</g, "\\u003c") }}
      />
      <MarketingNav />

      <main>
        {/* What this page is about, the call to action, and a picture of it. */}
        <section aria-labelledby="page-title" className="bg-white">
          <div className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 sm:pb-16 lg:px-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-ink-500">
              <Link href={home} className="underline-offset-4 transition-colors hover:text-ink-950 hover:underline">
                {chrome.home}
              </Link>
              <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden />
              <span className="text-ink-700">{PAGE_LABELS[language][path]}</span>
            </nav>
            <div className={`mt-10 grid items-center gap-12 lg:gap-16 ${wholeApp ? "" : "lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]"}`}>
              <div className={wholeApp ? "max-w-3xl" : ""}>
                <p className="text-sm font-semibold text-brand-700">{page.eyebrow}</p>
                <h1
                  id="page-title"
                  className="mt-3 font-display text-[2.3rem] font-normal leading-[1.1] tracking-tight text-ink-950 sm:text-5xl"
                >
                  {page.h1}
                </h1>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-600">{page.intro}</p>
                <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
                  <TrialButton />
                  <DemoLink />
                </div>
              </div>
              {!wholeApp && (
                // One part of the product, drawn at the size of the home page's drawings.
                <div className="rounded-xl border border-ink-200 bg-ink-50 p-5 sm:p-8">
                  <div className="mx-auto h-72 w-full max-w-[28rem]">
                    <Visual />
                  </div>
                </div>
              )}
            </div>
          </div>
          {wholeApp && (
            // The whole appointments page, full width on a grey band as on the home page.
            <div className="border-t border-ink-200 bg-ink-50">
              <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
                <Visual />
              </div>
            </div>
          )}
        </section>

        {/* Comparison table (Excel page). */}
        {page.table && (
          <section className="border-t border-ink-200 bg-white">
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
              <h2 className={sectionTitle}>{chrome.sideBySide}</h2>
              <div className="mt-10 overflow-x-auto rounded-lg border border-ink-200">
                <table className="w-full min-w-[640px] text-start text-[15px]">
                  <thead className="bg-ink-50 text-sm text-ink-600">
                    <tr>
                      {page.table.head.map((h, i) => (
                        <th key={i} scope="col" className={`px-5 py-3.5 text-start font-semibold ${i === 2 ? "text-ink-950" : ""}`}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {page.table.rows.map(([subject, before, after]) => (
                      <tr key={subject} className="border-t border-ink-200 align-top">
                        <th scope="row" className="px-5 py-4 text-start font-semibold text-ink-900">
                          {subject}
                        </th>
                        <td className="px-5 py-4 text-ink-500">{before}</td>
                        <td className="px-5 py-4 text-ink-900">{after}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* What you can do: plain facts, two to a row. */}
        <section className="border-t border-ink-200 bg-ink-50">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <h2 className={sectionTitle}>{chrome.whatYouCan}</h2>
            <dl className="mt-10 grid gap-x-12 sm:grid-cols-2">
              {page.points.map((p) => (
                <div key={p.title} className="border-t border-ink-300 py-6">
                  <dt className="text-base font-semibold text-ink-950">{p.title}</dt>
                  <dd className="mt-2 text-[15px] leading-relaxed text-ink-600">{p.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* How it works: the first three things to do. */}
        <section className="border-t border-ink-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <h2 className={sectionTitle}>{chrome.howItWorks}</h2>
            <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
              {page.steps.map((s, i) => (
                <li key={s.title} className="border-t-2 border-ink-900 pt-5">
                  <p className="text-sm font-semibold tabular-nums text-brand-700">{i + 1}.</p>
                  <h3 className="mt-2 text-base font-semibold text-ink-950">{s.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-600">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Questions (also given to search engines as structured data). */}
        <section className="border-t border-ink-200 bg-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-20 lg:px-8">
            <h2 className={sectionTitle}>{chrome.questions}</h2>
            <div className="border-b border-ink-200">
              {page.faq.map((f) => (
                <details key={f.q} className="group border-t border-ink-200 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-start text-base font-semibold text-ink-950 transition-colors hover:text-brand-700 sm:text-[17px]">
                    {f.q}
                    <ChevronDown className="h-5 w-5 shrink-0 text-ink-400 transition-transform duration-200 group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="pb-6 pe-10 text-[15px] leading-relaxed text-ink-600">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Related pages: links between them help visitors and search engines alike. */}
        <section className="border-t border-ink-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
            <h2 className="text-base font-semibold text-ink-950">{chrome.related}</h2>
            <ul className="mt-5 grid gap-x-10 sm:grid-cols-3">
              {meta.related.map((r) => (
                <li key={r} className="border-t border-ink-200">
                  <Link
                    href={localePath(language, r)}
                    className="group flex items-center justify-between gap-3 py-4 text-[15px] font-medium text-ink-800 transition-colors hover:text-brand-700"
                  >
                    {PAGE_LABELS[language][r]}
                    <ArrowRight className="h-4 w-4 shrink-0 text-ink-400 transition-colors group-hover:text-brand-700 rtl:rotate-180" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <FinalCta />
      </main>
      <MarketingFooter />
    </div>
  );
}
