"use client";

import Link from "next/link";
import type { ComponentType } from "react";
import { Check, ChevronRight, Plus, Shield } from "lucide-react";
import { localePath, SITE_URL, type Locale } from "@/lib/i18n/locale-routes";
import { translate, useTranslation } from "@/lib/i18n";
import { arabicFont } from "../fonts";
import { MarketingNav } from "../MarketingNav";
import { MarketingFooter } from "../MarketingFooter";
import { FinalCta } from "../FinalCta";
import { DemoLink, TrialButton } from "../CtaButtons";
import { ProductMockup } from "../ProductMockup";
import { BillingVisual, CalendarVisual, ChartVisual, LabVisual, RoomsVisual, WhatsAppVisual } from "../FeatureVisuals";
import { CONTENT, PAGE_META, type PagePath, type VisualKey } from "./pages";
import { PAGE_LABELS } from "./labels";

/** Roles and what each may do: drawn for the branches page (made-up names). */
function RolesVisual() {
  const { t } = useTranslation();
  const roles: [string, number][] = [
    [t("uiSeo.roleAdmin"), 5],
    [t("uiSeo.roleDentist"), 4],
    [t("auth.roleSecretary"), 3],
    [t("auth.roleAssistant"), 2],
  ];
  return (
    <div dir="ltr" className="relative flex h-full w-full flex-col justify-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-b from-ink-50 to-white p-6 ring-1 ring-ink-100">
      {roles.map(([name, allowed]) => (
        <div key={name} className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-2xs ring-1 ring-ink-100">
          <Shield className="h-4 w-4 text-brand-500" aria-hidden />
          <span className="w-24 text-sm font-semibold text-ink-800">{name}</span>
          <span className="flex flex-1 gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={`h-2 flex-1 rounded-full ${i < allowed ? "bg-brand-400" : "bg-ink-100"}`} />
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
 * landing page's navigation, picture, call to action and footer. Rendered on
 * the server in its language, so search engines read it as it is.
 */
export function SeoPage({ language, path }: { language: Locale; path: PagePath }) {
  const { chrome, pages } = CONTENT[language];
  const page = pages[path];
  const meta = PAGE_META[path];
  const Visual = VISUALS[meta.visual];
  const home = localePath(language, "/");

  return (
    <div className={`marketing min-h-screen bg-white ${arabicFont.variable}`}>
      <script
        type="application/ld+json"
        // Our own fixed words only; nothing a visitor typed.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(language, path)).replace(/</g, "\\u003c") }}
      />
      <MarketingNav />

      <main>
        {/* Hero: what this page is about, the call to action, and a picture of it. */}
        <section className="relative isolate overflow-hidden bg-ink-950 pb-20 pt-32 text-white sm:pb-24 sm:pt-40">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -top-40 left-1/4 h-[32rem] w-[48rem] bg-[radial-gradient(closest-side,rgb(59_130_246/0.35),transparent)]" />
            <div className="absolute -bottom-48 right-0 h-[28rem] w-[28rem] bg-[radial-gradient(closest-side,rgb(65_168_173/0.28),transparent)]" />
          </div>
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <nav aria-label={translate(language, "uiSeo.breadcrumb")} className="flex items-center gap-1.5 text-sm text-white/50">
                <Link href={home} className="transition-colors hover:text-white">
                  {chrome.home}
                </Link>
                <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden />
                <span className="text-white/80">{PAGE_LABELS[language][path]}</span>
              </nav>
              <p className="mt-8 text-xs font-semibold uppercase tracking-[0.24em] text-leaf-300">{page.eyebrow}</p>
              <h1 className="mt-5 font-display text-[2.6rem] font-medium leading-[1.05] tracking-tight sm:text-6xl">{page.h1}</h1>
              <p className="mt-7 max-w-xl text-base leading-relaxed text-white/65 sm:text-lg">{page.intro}</p>
              <div className="mt-10 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
                <TrialButton tone="onDark" />
                <DemoLink tone="onDark" />
              </div>
            </div>
            {meta.visual === "mockup" ? (
              // The whole app, as on the home page: it brings its own frame.
              <div className="w-full">
                <Visual />
              </div>
            ) : (
              // One feature, drawn for the white card of the home page tour: same card, same size.
              <div className="flex w-full items-center justify-center rounded-[2rem] bg-gradient-to-br from-white/10 to-white/[0.03] p-6 ring-1 ring-white/10 sm:p-10">
                <div className="h-[17.5rem] w-full max-w-[27.5rem] rounded-2xl bg-white shadow-[0_40px_80px_-30px_rgb(0_0_0/0.55)] sm:[zoom:1.15]">
                  <Visual />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Comparison table (Excel page). */}
        {page.table && (
          <section className="mx-auto max-w-5xl px-4 pt-24 sm:px-6 lg:px-8">
            <h2 className="font-display text-3xl font-medium tracking-tight text-ink-950 sm:text-4xl">{chrome.sideBySide}</h2>
            <div className="mt-10 overflow-x-auto rounded-2xl ring-1 ring-ink-200">
              <table className="w-full min-w-[640px] text-start text-[15px]">
                <thead className="bg-ink-50 text-sm text-ink-500">
                  <tr>
                    {page.table.head.map((h, i) => (
                      <th key={i} scope="col" className={`px-5 py-4 text-start font-semibold ${i === 2 ? "text-brand-700" : ""}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {page.table.rows.map(([subject, before, after]) => (
                    <tr key={subject} className="border-t border-ink-100 align-top">
                      <th scope="row" className="px-5 py-4 text-start font-semibold text-ink-900">
                        {subject}
                      </th>
                      <td className="px-5 py-4 text-ink-500">{before}</td>
                      <td className="px-5 py-4 text-ink-900">
                        <span className="flex gap-2">
                          <Check className="mt-1 h-4 w-4 shrink-0 text-leaf-600" aria-hidden />
                          {after}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* What you can do. */}
        <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-medium tracking-tight text-ink-950 sm:text-4xl">{chrome.whatYouCan}</h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {page.points.map((p) => (
              <article key={p.title} className="rounded-2xl bg-white p-7 ring-1 ring-ink-200 transition-shadow hover:shadow-[0_20px_40px_-28px_rgb(19_24_35/0.35)]">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 ring-1 ring-brand-100">
                  <Check className="h-4 w-4 text-brand-600" aria-hidden />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-ink-950">{p.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-600">{p.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* How it works. */}
        <section className="bg-ink-50/70 py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-3xl font-medium tracking-tight text-ink-950 sm:text-4xl">{chrome.howItWorks}</h2>
            <ol className="mt-12 grid gap-5 md:grid-cols-3">
              {page.steps.map((s, i) => (
                <li key={s.title} className="rounded-2xl bg-white p-7 ring-1 ring-ink-200">
                  <span className="font-display text-4xl font-medium text-brand-600">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-4 text-lg font-semibold text-ink-950">{s.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-600">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Questions (also given to search engines as structured data). */}
        <section className="mx-auto max-w-3xl px-4 py-24 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-medium tracking-tight text-ink-950 sm:text-4xl">{chrome.questions}</h2>
          <div className="mt-10 border-b border-ink-200">
            {page.faq.map((f) => (
              <details key={f.q} className="group border-t border-ink-200 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-start text-lg font-medium text-ink-950 transition-colors hover:text-brand-700">
                  {f.q}
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ring-ink-200 transition-all duration-300 group-open:rotate-45 group-open:bg-ink-950 group-open:text-white group-open:ring-ink-950">
                    <Plus className="h-4 w-4" aria-hidden />
                  </span>
                </summary>
                <p className="pb-6 pe-12 text-[15px] leading-relaxed text-ink-600">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Related pages: links between them help visitors and search engines alike. */}
        <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-ink-400">{chrome.related}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {meta.related.map((r) => (
              <Link
                key={r}
                href={localePath(language, r)}
                className="group flex items-center justify-between rounded-2xl p-6 ring-1 ring-ink-200 transition-colors hover:bg-ink-50"
              >
                <span>
                  <span className="block text-lg font-semibold text-ink-950">{PAGE_LABELS[language][r]}</span>
                  <span className="mt-1 block text-sm text-ink-500">{chrome.learnMore}</span>
                </span>
                <ChevronRight className="h-5 w-5 text-ink-400 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden />
              </Link>
            ))}
          </div>
        </section>

        <FinalCta />
      </main>
      <MarketingFooter />
    </div>
  );
}
