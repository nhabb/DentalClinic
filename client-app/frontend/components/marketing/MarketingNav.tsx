"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath } from "@/lib/i18n/locale-routes";
import { Menu, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { Wordmark } from "@/components/brand/BrandMark";
import { TrialButton } from "./CtaButtons";
import { LanguagePicker } from "./LanguagePicker";
import { SECTIONS } from "./site";

const LINKS = [
  { id: SECTIONS.features, key: "marketing.nav.features" },
  { id: SECTIONS.flow, key: "marketing.nav.flow" },
  { id: SECTIONS.security, key: "marketing.nav.security" },
  { id: SECTIONS.pricing, key: "marketing.nav.pricing" },
  { id: SECTIONS.faq, key: "marketing.nav.faq" },
];

/** The section crossing the middle of the screen, for the nav's active link. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ids]);
  return active;
}

/**
 * Sits over the dark hero with light text, then turns into a white bar once
 * the page scrolls, so it stays readable over the light sections below.
 */
export function MarketingNav({ showPricing = false }: { showPricing?: boolean }) {
  const { t, language } = useTranslation();
  const pathname = usePathname();
  // On the home page the links are its sections; elsewhere they lead back to them.
  const home = localePath(language, "/");
  const sectionHref = (id: string) => (pathname === home ? `#${id}` : `${home}#${id}`);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  // Pricing is linked only while the page shows it (a plan is offered).
  const links = useMemo(() => LINKS.filter((l) => showPricing || l.id !== SECTIONS.pricing), [showPricing]);
  const ids = useMemo(() => links.map((l) => l.id), [links]);
  const active = useActiveSection(ids);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const solid = scrolled || open;
  const tone = solid ? "onLight" : "onDark";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        solid ? "border-b border-ink-200/60 bg-white/80 backdrop-blur-xl backdrop-saturate-150" : "border-b border-transparent"
      }`}
    >
      <nav className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Link href={home} aria-label="Basmaflow" className="shrink-0">
          <Wordmark tone={solid ? "dark" : "light"} />
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {links.map((l) => {
            const isActive = active === l.id;
            return (
              <li key={l.id}>
                <a
                  href={sectionHref(l.id)}
                  aria-current={isActive ? "true" : undefined}
                  className={`relative rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    solid
                      ? isActive
                        ? "text-ink-950"
                        : "text-ink-500 hover:text-ink-950"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  {t(l.key)}
                  <span
                    aria-hidden
                    className={`absolute inset-x-4 -bottom-0.5 h-px origin-center bg-ink-950 transition-transform duration-300 ${
                      solid && isActive ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </a>
              </li>
            );
          })}
        </ul>

        <div className="hidden items-center gap-4 lg:flex">
          <LanguagePicker tone={tone} />
          <Link
            href="/login"
            className={`text-sm font-semibold transition-colors ${solid ? "text-ink-600 hover:text-ink-950" : "text-white/80 hover:text-white"}`}
          >
            {t("marketing.nav.login")}
          </Link>
          <TrialButton tone={tone} size="sm" />
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? t("marketing.nav.close") : t("marketing.nav.menu")}
          className={`rounded-lg p-2 lg:hidden ${solid ? "text-ink-900" : "text-white"}`}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-ink-200/60 bg-white px-4 pb-6 pt-2 lg:hidden">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.id}>
                <a
                  href={sectionHref(l.id)}
                  onClick={() => setOpen(false)}
                  className="block border-b border-ink-100 px-1 py-4 font-display text-xl text-ink-900"
                >
                  {t(l.key)}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center justify-between gap-3">
            <LanguagePicker tone="onLight" />
            <Link href="/login" className="text-sm font-semibold text-ink-700">
              {t("marketing.nav.login")}
            </Link>
          </div>
          <TrialButton tone="onLight" className="mt-5 w-full" />
        </div>
      )}
    </header>
  );
}
