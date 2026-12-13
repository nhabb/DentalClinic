"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath } from "@/lib/i18n/locale-routes";
import { openCookieSettings } from "@/lib/consent";
import { PAGE_LABELS } from "./seo/labels";
import { PAGE_PATHS } from "./seo/paths";
import { useTranslation } from "@/lib/i18n";
import { Wordmark } from "@/components/brand/BrandMark";
import { LanguagePicker } from "./LanguagePicker";
import { CONTACT, SECTIONS, whatsappHref } from "./site";
import { EmailMenu } from "@/components/ui/EmailMenu";

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-sm font-semibold text-ink-950">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm text-ink-600">{children}</ul>
    </div>
  );
}

const linkClass = "transition-colors hover:text-ink-950 hover:underline underline-offset-4";

export function MarketingFooter() {
  const { t, language } = useTranslation();
  const pathname = usePathname();
  const home = localePath(language, "/");
  const sectionHref = (id: string) => (pathname === home ? `#${id}` : `${home}#${id}`);
  const wa = whatsappHref(t("marketing.cta.whatsappMessage"));
  return (
    <footer className="border-t border-ink-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]">
          <div>
            <Wordmark tone="dark" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-600">{t("marketing.footer.tagline")}</p>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-500">{t("marketing.footer.name")}</p>
            <div className="mt-5">
              <LanguagePicker />
            </div>
          </div>

          {/* Every search page, linked from every page: how visitors and search engines find them. */}
          <Column title={t("marketing.nav.features")}>
            {PAGE_PATHS.map((p) => (
              <li key={p}>
                <Link href={localePath(language, p)} className={linkClass}>
                  {PAGE_LABELS[language][p]}
                </Link>
              </li>
            ))}
          </Column>

          <Column title={t("marketing.footer.product")}>
            <li><a href={sectionHref(SECTIONS.flow)} className={linkClass}>{t("marketing.nav.flow")}</a></li>
            <li><a href={sectionHref(SECTIONS.features)} className={linkClass}>{t("marketing.nav.features")}</a></li>
            <li><a href={sectionHref(SECTIONS.security)} className={linkClass}>{t("marketing.nav.security")}</a></li>
            <li><a href={sectionHref(SECTIONS.faq)} className={linkClass}>{t("marketing.nav.faq")}</a></li>
            <li><Link href="/login" className={linkClass}>{t("marketing.nav.login")}</Link></li>
          </Column>

          <Column title={t("marketing.footer.contact")}>
            <li dir="ltr" className="text-start">
              <EmailMenu to={CONTACT.email} subject={t("marketing.cta.emailSubject")} className={linkClass}>{CONTACT.email}</EmailMenu>
            </li>
            <li dir="ltr" className="text-start">
              <EmailMenu to={CONTACT.supportEmail} subject={t("marketing.footer.support")} className={linkClass}>{CONTACT.supportEmail}</EmailMenu>
            </li>
            {wa && (
              <li><a href={wa} target="_blank" rel="noopener noreferrer" className={linkClass}>WhatsApp</a></li>
            )}
          </Column>

          <Column title={t("marketing.footer.legal")}>
            <li><Link href="/privacy-policy" className={linkClass}>{t("marketing.footer.privacy")}</Link></li>
            <li><Link href="/terms-of-service" className={linkClass}>{t("marketing.footer.terms")}</Link></li>
            <li><Link href="/refund-policy" className={linkClass}>{t("marketing.footer.refunds")}</Link></li>
            <li><Link href="/cookie-policy" className={linkClass}>{t("marketing.footer.cookies")}</Link></li>
            <li>
              <button type="button" onClick={openCookieSettings} className={`text-start ${linkClass}`}>
                {t("cookies.settingsLink")}
              </button>
            </li>
          </Column>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-ink-200 pt-6 text-sm text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Basmaflow. {t("marketing.footer.rights")}
          </p>
          <p dir="ltr">basmaflow.com</p>
        </div>
      </div>
    </footer>
  );
}
