"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { CONTACT, whatsappHref } from "./site";
import { EmailMenu } from "@/components/ui/EmailMenu";
import { useSignupsOpen } from "@/lib/useSignupsOpen";

type Tone = "onDark" | "onLight";

const ARROW =
  "h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1";

/**
 * The main action: start a free trial (/signup). Solid white on dark, solid
 * ink on light: one quiet, confident button rather than a gradient. While
 * sign-ups are closed (the console's switch) it reads "Get started" and the
 * sign-up page offers the ways to reach us instead of the form.
 */
export function TrialButton({
  tone,
  size = "lg",
  label,
  className = "",
}: {
  tone: Tone;
  size?: "sm" | "lg";
  label?: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const open = useSignupsOpen();
  const sizing = size === "sm" ? "h-10 px-5 text-sm" : "h-[3.25rem] px-7 text-[15px]";
  const colours =
    tone === "onDark"
      ? "bg-white text-ink-950 shadow-[0_8px_30px_-8px_rgb(147_197_253/0.45)] hover:bg-brand-50 focus-visible:ring-white/60"
      : "bg-ink-950 text-white shadow-[0_8px_24px_-10px_rgb(19_24_35/0.6)] hover:bg-ink-800 focus-visible:ring-ink-400";
  return (
    <Link
      href="/signup"
      className={`group inline-flex items-center justify-center gap-2.5 rounded-full font-semibold transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent ${sizing} ${colours} ${className}`}
    >
      {open === false ? t("marketing.cta.getStarted") : (label ?? t("marketing.cta.trial"))}
      <ArrowRight className={ARROW} aria-hidden />
    </Link>
  );
}

/**
 * The second action, a quiet link beside the main button: book a demo on
 * WhatsApp with the request typed in, or by email while no WhatsApp number
 * is set (site.ts).
 */
export function DemoLink({ tone, className = "" }: { tone: Tone; className?: string }) {
  const { t } = useTranslation();
  const wa = whatsappHref(t("marketing.cta.whatsappMessage"));
  const colours = tone === "onDark" ? "text-white/75 hover:text-white" : "text-ink-600 hover:text-ink-950";
  const look = `group inline-flex h-[3.25rem] items-center justify-center gap-2 px-3 text-[15px] font-semibold transition-colors ${colours} ${className}`;
  if (!wa) {
    return (
      <EmailMenu to={CONTACT.email} subject={t("marketing.cta.emailSubject")} className={look}>
        {t("marketing.cta.demo")}
        <ArrowRight className={ARROW} aria-hidden />
      </EmailMenu>
    );
  }
  return (
    <a href={wa} target="_blank" rel="noopener noreferrer" className={look}>
      {t("marketing.cta.demoWhatsapp")}
      <ArrowRight className={ARROW} aria-hidden />
    </a>
  );
}
