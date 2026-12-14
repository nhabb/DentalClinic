"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useTranslation } from "@/lib/i18n";
import { Wordmark } from "@/components/brand/BrandMark";
import { LanguagePicker } from "@/components/marketing/LanguagePicker";
import { arabicFont } from "@/components/marketing/fonts";

/*
 * The sign-in pages (log in, sign up, forgot password, set password): a quiet
 * grey page, the name and the language at the top, the form on a white sheet
 * in the middle, the legal links at the bottom. The console's sign-in pages
 * (super-admin-app components/console/AuthShell.tsx) are drawn the same way;
 * keep the two in step.
 */

/** The form controls every sign-in page shares. */
export const AUTH_INPUT =
  "block h-11 w-full rounded-lg border border-ink-300 bg-white px-3.5 text-[15px] text-ink-950 placeholder:text-ink-400 transition-colors hover:border-ink-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20";
export const AUTH_LABEL = "mb-1.5 block text-sm font-medium text-ink-800";
/** The page's title and the line under it. */
export const AUTH_TITLE = "text-2xl font-semibold tracking-tight text-ink-950";
export const AUTH_SUBTITLE = "mt-2 text-[15px] leading-relaxed text-ink-600";

/** The full-width button of a sign-in form, with a spinner while it works. */
export function AuthSubmit({ busy, busyLabel, children }: { busy: boolean; busyLabel: string; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 text-[15px] font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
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
    <p role="alert" className="mt-6 rounded-lg border border-brick-200 bg-brick-50 px-3.5 py-3 text-sm text-brick-800">
      {children}
    </p>
  );
}

export function AuthShell({
  width = "sm",
  aside,
  children,
}: {
  /** sm: a sign-in form; md: a longer form; lg: room for plans side by side (the paused page). */
  width?: "sm" | "md" | "lg";
  /** Shown beside the form on a wide screen (the clickable product preview). */
  aside?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className={`marketing auth-shell flex min-h-screen flex-col bg-ink-50 text-ink-900 ${arabicFont.variable}`}>
      <header className="flex items-center justify-between gap-4 px-4 py-5 sm:px-8">
        <Link href="/" aria-label="Basmaflow">
          <Wordmark tone="dark" />
        </Link>
        <LanguagePicker tone="onLight" />
      </header>

      <main className="flex flex-1 justify-center gap-14 px-4 pb-10 pt-2 sm:items-center sm:pt-0">
        <div
          className={`w-full ${width === "lg" ? "max-w-4xl" : width === "md" ? "max-w-lg" : "max-w-md"} shrink-0 rounded-xl border border-ink-200 bg-white px-5 py-8 sm:px-10 sm:py-10`}
        >
          {children}
        </div>
        {aside && <div className="hidden w-full max-w-xl xl:block">{aside}</div>}
      </main>

      <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-4 pb-8 text-xs text-ink-500">
        <span>© {new Date().getFullYear()} Basmaflow</span>
        <Link href="/privacy-policy" className="hover:text-ink-900 hover:underline underline-offset-4">
          {t("legal.privacy")}
        </Link>
        <Link href="/terms-of-service" className="hover:text-ink-900 hover:underline underline-offset-4">
          {t("legal.terms")}
        </Link>
      </footer>
    </div>
  );
}
