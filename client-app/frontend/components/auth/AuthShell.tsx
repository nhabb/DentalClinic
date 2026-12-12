"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useTranslation } from "@/lib/i18n";
import { Wordmark } from "@/components/brand/BrandMark";
import { LanguagePicker } from "@/components/marketing/LanguagePicker";
import { arabicFont } from "@/components/marketing/fonts";

/** The form controls every sign-in page shares. */
export const AUTH_INPUT =
  "block h-12 w-full rounded-xl border border-ink-200 bg-white px-4 text-[15px] text-ink-950 placeholder:text-ink-400 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10";
export const AUTH_LABEL = "mb-2 block text-sm font-medium text-ink-700";

/** The dark full-width button of a sign-in form, with a spinner while it works. */
export function AuthSubmit({ busy, busyLabel, children }: { busy: boolean; busyLabel: string; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink-950 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(19_24_35/0.7)] transition-colors hover:bg-ink-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {busy ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** A red line above a form. */
export function AuthError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-8 rounded-xl border border-brick-200 bg-brick-50 px-4 py-3 text-sm text-brick-700">
      {children}
    </p>
  );
}

/** The photo panel's words for the sign-in pages: the landing page's headline. */
export function BrandPanel() {
  const { t } = useTranslation();
  return (
    <>
      <p className="font-display text-5xl font-medium leading-[1.04] tracking-tight text-white xl:text-6xl">
        {t("marketing.hero.titleStart")}
        <br />
        <span className="italic text-leaf-200 rtl:not-italic">{t("marketing.hero.titleAccent")}</span>
      </p>
      <p className="mt-6 max-w-sm text-base leading-relaxed text-white/60">{t("marketing.footer.tagline")}</p>
    </>
  );
}

/**
 * The frame of every sign-in page (log in, sign up, forgot password, set
 * password): a clinic photo with `panel` over it on large screens, and the
 * form column with the logo, the language picker and `children`.
 */
export function AuthShell({
  photo,
  panel,
  width = "sm",
  children,
}: {
  photo: string;
  panel: ReactNode;
  width?: "sm" | "md";
  children: ReactNode;
}) {
  return (
    <div className={`marketing min-h-screen bg-white lg:grid lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] ${arabicFont.variable}`}>
      <aside className="relative isolate hidden overflow-hidden bg-ink-950 lg:block">
        <img src={photo} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover saturate-[0.8]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-700/35 to-leaf-600/20 mix-blend-multiply" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950/95 via-ink-950/35 to-ink-950/50" />
        <div className="flex h-full flex-col justify-between p-12 xl:p-16">
          <Link href="/" aria-label="Basmaflow" className="w-fit">
            <Wordmark tone="light" />
          </Link>
          <div className="max-w-lg">{panel}</div>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col px-6 py-7 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="Basmaflow" className="lg:invisible">
            <Wordmark tone="dark" />
          </Link>
          <LanguagePicker tone="onLight" />
        </div>
        <div className={`mx-auto flex w-full flex-1 flex-col justify-center py-12 ${width === "md" ? "max-w-md" : "max-w-sm"}`}>
          {children}
        </div>
        <p className="text-center text-xs text-ink-400">© {new Date().getFullYear()} Basmaflow</p>
      </main>
    </div>
  );
}
