"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath } from "@/lib/i18n/locale-routes";
import { Menu, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { Wordmark } from "@/components/brand/BrandMark";
import { TrialButton } from "./CtaButtons";
import { LanguagePicker } from "./LanguagePicker";
import { SECTIONS } from "./site";

/** In the order the sections come on the home page. */
const LINKS = [
  { id: SECTIONS.flow, key: "marketing.nav.flow" },
  { id: SECTIONS.features, key: "marketing.nav.features" },
  { id: SECTIONS.security, key: "marketing.nav.security" },
  { id: SECTIONS.pricing, key: "marketing.nav.pricing" },
  { id: SECTIONS.faq, key: "marketing.nav.faq" },
];

/** A plain white bar that stays at the top: the name, the sections, the language, signing in. */
export function MarketingNav({ showPricing = false }: { showPricing?: boolean }) {
  const { t, language } = useTranslation();
  const pathname = usePathname();
  // On the home page the links are its sections; elsewhere they lead back to them.
  const home = localePath(language, "/");
  const sectionHref = (id: string) => (pathname === home ? `#${id}` : `${home}#${id}`);
  const [open, setOpen] = useState(false);
  // Pricing is linked only while the page shows it (a plan is offered).
  const links = useMemo(() => LINKS.filter((l) => showPricing || l.id !== SECTIONS.pricing), [showPricing]);

  return (
    <header className="sticky top-0 z-50 border-b border-ink-200 bg-white/95 backdrop-blur-sm">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Link href={home} aria-label="Basmaflow" className="shrink-0">
          <Wordmark tone="dark" />
        </Link>

        <ul className="hidden items-center gap-7 lg:flex">
          {links.map((l) => (
            <li key={l.id}>
              <a href={sectionHref(l.id)} className="text-sm font-medium text-ink-600 transition-colors hover:text-ink-950">
                {t(l.key)}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-5 lg:flex">
          <LanguagePicker />
          <Link href="/login" className="text-sm font-semibold text-ink-700 transition-colors hover:text-ink-950">
            {t("marketing.nav.login")}
          </Link>
          <TrialButton size="sm" />
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="site-menu"
          aria-label={open ? t("marketing.nav.close") : t("marketing.nav.menu")}
          className="-me-2 rounded-md p-2 text-ink-900 lg:hidden"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {open && (
        <div id="site-menu" className="border-t border-ink-200 bg-white px-4 pb-6 pt-2 lg:hidden">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.id}>
                <a
                  href={sectionHref(l.id)}
                  onClick={() => setOpen(false)}
                  className="block border-b border-ink-100 px-1 py-3.5 text-base font-medium text-ink-900"
                >
                  {t(l.key)}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center justify-between gap-3">
            <LanguagePicker />
            <Link href="/login" className="text-sm font-semibold text-ink-700">
              {t("marketing.nav.login")}
            </Link>
          </div>
          <TrialButton className="mt-5 w-full" />
        </div>
      )}
    </header>
  );
}
