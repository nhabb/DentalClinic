"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath } from "@/lib/i18n/locale-routes";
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
      <p className="text-sm font-semibold text-white">{title}</p>
      <ul className="mt-4 space-y-3 text-sm text-white/55">{children}</ul>
    </div>
  );
}

const linkClass = "transition hover:text-white";

export function MarketingFooter() {
  const { t, language } = useTranslation();
  const pathname = usePathname();
  const home = localePath(language, "/");
  const sectionHref = (id: string) => (pathname === home ? `#${id}` : `${home}#${id}`);
  const wa = whatsappHref(t("marketing.cta.whatsappMessage"));
  return (
    <footer className="bg-ink-950 text-white">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,2fr)_repeat(5,minmax(0,1fr))]">
          <div>
            <Wordmark tone="light" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/55">{t("marketing.footer.tagline")}</p>
            <div className="mt-6">
              <LanguagePicker tone="onDark" />
            </div>
          </div>

          <Column title={t("marketing.footer.product")}>
            <li><a href={sectionHref(SECTIONS.features)} className={linkClass}>{t("marketing.nav.features")}</a></li>
            <li><a href={sectionHref(SECTIONS.flow)} className={linkClass}>{t("marketing.nav.flow")}</a></li>
            <li><a href={sectionHref(SECTIONS.security)} className={linkClass}>{t("marketing.nav.security")}</a></li>
            <li><a href={sectionHref(SECTIONS.faq)} className={linkClass}>{t("marketing.nav.faq")}</a></li>
          </Column>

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

          <Column title={t("marketing.footer.account")}>
            <li><Link href="/login" className={linkClass}>{t("marketing.nav.login")}</Link></li>
          </Column>

          <Column title={t("marketing.footer.legal")}>
            <li><Link href="/privacy-policy" className={linkClass}>{t("marketing.footer.privacy")}</Link></li>
            <li><Link href="/terms-of-service" className={linkClass}>{t("marketing.footer.terms")}</Link></li>
            <li><Link href="/refund-policy" className={linkClass}>{t("marketing.footer.refunds")}</Link></li>
            <li><Link href="/cookie-policy" className={linkClass}>{t("marketing.footer.cookies")}</Link></li>
          </Column>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-8 text-sm text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Basmaflow. {t("marketing.footer.rights")}
          </p>
          <p dir="ltr">basmaflow.com</p>
        </div>
      </div>
    </footer>
  );
}
