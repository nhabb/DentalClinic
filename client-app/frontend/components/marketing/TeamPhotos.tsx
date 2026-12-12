"use client";

import { useTranslation } from "@/lib/i18n";
import { SectionHeading } from "./SectionHeading";

/* Photos in public/marketing (see CREDITS.md there). Each gets the same cool
 * blue-to-teal wash so stock photos of different temperatures read as one
 * set with the rest of the page. On screens with a pointer the line under
 * each title appears on hover; on touch screens it is always shown. */
type Tile = {
  key: "dentists" | "frontDesk" | "assistants" | "lab" | "owners";
  src: string;
  alt: string;
  /** Placement in the 4-column mosaic on large screens. */
  place: string;
  position?: string;
};

const TILES: Tile[] = [
  { key: "dentists", src: "/marketing/implant.avif", alt: "altImplant", place: "lg:col-start-1 lg:row-span-2" },
  { key: "frontDesk", src: "/marketing/waiting-room.avif", alt: "altWaiting", place: "sm:col-span-2 lg:col-span-2", position: "object-[center_70%]" },
  { key: "assistants", src: "/marketing/instruments.avif", alt: "altInstruments", place: "lg:col-start-4 lg:row-span-2 lg:row-start-1" },
  { key: "lab", src: "/marketing/denture.avif", alt: "altDenture", place: "lg:col-start-2 lg:row-start-2" },
  { key: "owners", src: "/marketing/tooth-model.avif", alt: "altToothModel", place: "lg:col-start-3 lg:row-start-2" },
];

export function TeamPhotos() {
  const { t } = useTranslation();
  return (
    <section className="bg-white pb-28 sm:pb-40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          num="02"
          eyebrow={t("marketing.team.eyebrow")}
          title={t("marketing.team.title")}
          subtitle={t("marketing.team.subtitle")}
        />

        <div data-reveal className="mt-16 grid gap-4 sm:grid-cols-2 lg:h-[42rem] lg:grid-cols-4 lg:grid-rows-2">
          {TILES.map((tile) => (
            <figure key={tile.key} className={`group relative isolate h-80 overflow-hidden rounded-[1.75rem] bg-ink-900 lg:h-auto ${tile.place}`}>
              <img
                src={tile.src}
                alt={t(`marketing.team.${tile.alt}`)}
                loading="lazy"
                decoding="async"
                className={`absolute inset-0 -z-10 h-full w-full object-cover saturate-[0.8] transition duration-[1.2s] ease-out group-hover:scale-[1.04] ${tile.position ?? ""}`}
              />
              <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-600/30 to-leaf-500/20 mix-blend-multiply" />
              <div
                aria-hidden
                className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950/85 via-ink-950/20 to-transparent transition-opacity duration-500 group-hover:opacity-100 [@media(hover:hover)]:opacity-80"
              />
              <figcaption className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                <p className="font-display text-2xl font-medium text-white">{t(`marketing.team.${tile.key}Title`)}</p>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/75 transition-all duration-500 ease-out [@media(hover:hover)]:translate-y-2 [@media(hover:hover)]:opacity-0 group-hover:translate-y-0 group-hover:opacity-100">
                  {t(`marketing.team.${tile.key}Text`)}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
