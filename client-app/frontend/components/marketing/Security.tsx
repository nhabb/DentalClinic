"use client";

import { FileLock2, Globe2, KeyRound, ShieldCheck, UserCheck } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { SectionHeading } from "./SectionHeading";
import { SECTIONS } from "./site";

const ITEMS = [
  { key: "i1", icon: ShieldCheck },
  { key: "i2", icon: FileLock2 },
  { key: "i3", icon: KeyRound },
  { key: "i4", icon: UserCheck },
  { key: "i5", icon: Globe2 },
];

/** Plain type and hairlines: trust reads better without decoration. */
export function Security() {
  const { t } = useTranslation();
  return (
    <section id={SECTIONS.security} className="scroll-mt-20 bg-white py-28 sm:py-40">
      <div className="mx-auto grid max-w-7xl gap-14 px-4 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:px-8">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHeading
            num="05"
            align="start"
            eyebrow={t("marketing.security.eyebrow")}
            title={t("marketing.security.title")}
            subtitle={t("marketing.security.text")}
          />
        </div>

        <ul data-reveal className="grid gap-x-12 sm:grid-cols-2">
          {ITEMS.map(({ key, icon: Icon }) => (
            <li key={key} className="group border-t border-ink-200 py-8">
              <Icon className="h-5 w-5 text-brand-600 transition-colors duration-300 group-hover:text-leaf-500" aria-hidden />
              <h3 className="mt-5 font-display text-xl font-medium text-ink-950">{t(`marketing.security.${key}Title`)}</h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-ink-500">{t(`marketing.security.${key}Text`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
