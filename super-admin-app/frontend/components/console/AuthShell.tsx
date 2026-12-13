import { ShieldCheck } from "lucide-react";
import { Wordmark } from "@/components/brand/BrandMark";

/*
 * The console's sign-in pages (sign in, forgot password): a quiet grey page,
 * the name with "Console" at the top, the form on a white sheet in the
 * middle. Drawn like the clinic app's sign-in pages
 * (client-app/frontend/components/auth/AuthShell.tsx); keep the two in step.
 */

/** The text field of the sign-in pages. */
export const AUTH_INPUT =
  "block h-11 w-full rounded-lg border border-ink-300 bg-white px-3.5 text-[15px] text-ink-950 placeholder:text-ink-400 transition-colors hover:border-ink-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20";

/** A field's label. */
export const AUTH_LABEL = "mb-1.5 block text-sm font-medium text-ink-800";

/** The full-width button of the sign-in pages. */
export const AUTH_BUTTON =
  "flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 text-[15px] font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60";

/** The sign-in pages' frame: the name, then the title, an error and the page's form. */
export function AuthShell({
  title,
  subtitle,
  error,
  children,
}: {
  title: string;
  subtitle: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    // The clinic app's radius scale (8px rounded-lg), so these pages match its sign-in pages exactly.
    <div className="flex min-h-screen flex-col bg-ink-50 text-ink-900 [--radius:0.5rem]">
      <header className="flex items-center gap-3 px-4 py-5 sm:px-8">
        <Wordmark tone="dark" />
        <span className="rounded-md border border-ink-300 px-2 py-0.5 text-xs font-semibold text-ink-600">Console</span>
      </header>

      <main className="flex flex-1 justify-center px-4 pb-10 pt-2 sm:items-center sm:pt-0">
        <div className="w-full max-w-md rounded-xl border border-ink-200 bg-white px-5 py-8 sm:px-10 sm:py-10">
          <p className="flex items-center gap-1.5 text-sm text-ink-600">
            <ShieldCheck className="h-4 w-4 text-brand-700" aria-hidden />
            For Basmaflow platform administrators
          </p>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink-950">{title}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-600">{subtitle}</p>

          {error && (
            <p role="alert" className="mt-6 rounded-lg border border-brick-200 bg-brick-50 px-3.5 py-3 text-sm text-brick-800">
              {error}
            </p>
          )}

          {children}
        </div>
      </main>

      <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-4 pb-8 text-xs text-ink-500">
        <span>© {new Date().getFullYear()} Basmaflow</span>
        <a href="https://basmaflow.com" className="underline-offset-4 hover:text-ink-900 hover:underline">
          basmaflow.com
        </a>
      </footer>
    </div>
  );
}

/** The spinner shown inside AUTH_BUTTON while a request runs. */
export function AuthSpinner() {
  return <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />;
}
