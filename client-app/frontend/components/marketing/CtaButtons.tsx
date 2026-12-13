"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n";
import { CONTACT, whatsappHref } from "./site";
import { EmailMenu } from "@/components/ui/EmailMenu";

/**
 * The one main action of the website: start a free trial (/signup). A plain
 * solid button in the brand blue, the same on every section.
 */
export function TrialButton({
  size = "lg",
  label,
  className = "",
}: {
  size?: "sm" | "lg";
  label?: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const sizing = size === "sm" ? "h-9 px-4 text-sm" : "h-12 px-6 text-[15px]";
  return (
    <Link
      href="/signup"
      className={`inline-flex items-center justify-center rounded-lg bg-brand-700 font-semibold text-white transition-colors hover:bg-brand-800 ${sizing} ${className}`}
    >
      {label ?? t("marketing.cta.trial")}
    </Link>
  );
}

/**
 * The second action, a quiet underlined link beside the button: book a demo
 * on WhatsApp with the request typed in, or by email while no WhatsApp number
 * is set (site.ts).
 */
export function DemoLink({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const wa = whatsappHref(t("marketing.cta.whatsappMessage"));
  const look = `text-[15px] font-semibold text-ink-800 underline decoration-ink-300 underline-offset-4 transition-colors hover:text-brand-700 hover:decoration-brand-400 ${className}`;
  if (!wa) {
    return (
      <EmailMenu to={CONTACT.email} subject={t("marketing.cta.emailSubject")} className={look}>
        {t("marketing.cta.demo")}
      </EmailMenu>
    );
  }
  return (
    <a href={wa} target="_blank" rel="noopener noreferrer" className={look}>
      {t("marketing.cta.demoWhatsapp")}
    </a>
  );
}
