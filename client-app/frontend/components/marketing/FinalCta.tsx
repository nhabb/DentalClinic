"use client";

import { useTranslation } from "@/lib/i18n";
import { BrandMark } from "@/components/brand/BrandMark";
import { DemoButton, EmailLink } from "./CtaButtons";
import { CONTACT } from "./site";

export function FinalCta() {
  const { t } = useTranslation();
  return (
    <section className="bg-white px-4 py-28 sm:px-6 sm:py-36 lg:px-8">
      <div
        data-reveal
        className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-[2.75rem] bg-ink-950 px-6 py-24 text-center text-white sm:px-16 sm:py-28"
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <img
            src="/marketing/xray.avif"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover opacity-[0.13] mix-blend-luminosity"
          />
          <div className="absolute -top-40 left-1/2 h-[30rem] w-[50rem] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(59_130_246/0.4),transparent)]" />
          <div className="absolute -bottom-40 right-[-8rem] h-[26rem] w-[26rem] bg-[radial-gradient(closest-side,rgb(65_168_173/0.3),transparent)]" />
        </div>
        <BrandMark className="mx-auto h-12 w-12" />
        <h2 className="mx-auto mt-9 max-w-3xl font-display text-4xl font-medium leading-[1.08] tracking-tight sm:text-6xl">
          {t("marketing.final.title")}
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-white/60 sm:text-lg">{t("marketing.final.text")}</p>
        <div className="mt-11 flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-4">
          <DemoButton tone="onDark" label={CONTACT.whatsapp ? t("marketing.final.whatsapp") : undefined} />
          <EmailLink tone="onDark" />
        </div>
      </div>
    </section>
  );
}
