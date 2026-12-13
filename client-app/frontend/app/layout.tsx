import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans, Fraunces } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'
import { Toaster } from 'sonner'
import Script from 'next/script'
import { EARLY_PREFERENCES_SCRIPT } from '@/lib/preferences-early'

/* Plus Jakarta Sans is the one face of the app, headings included: open
 * counters and a tall x-height keep dense tables legible. Fraunces stays
 * loaded for the public website only, which asks for it explicitly with
 * the `font-display` class. */
const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans-stack',
})

const display = Fraunces({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-display-stack',
  axes: ['SOFT', 'WONK'],
  // Only the website's headings use it; the italic is its headline's accent line.
  style: ['normal', 'italic'],
})

export const metadata: Metadata = {
  metadataBase: new URL('https://basmaflow.com'),
  // A page that names itself reads "Sign in · Basmaflow"; one that does not, the default.
  title: { default: 'Basmaflow · Dental clinic software', template: '%s · Basmaflow' },
  description: 'Appointments, dental charts, billing and WhatsApp reminders for dental clinics, in Arabic, English and French.',
  applicationName: 'Basmaflow',
  twitter: { card: 'summary_large_image' },
  keywords: 'dental clinic software, dental practice management, dental chart, clinic appointments, WhatsApp reminders, dental billing, Lebanon',
  authors: [{ name: 'Basmaflow' }],
  openGraph: {
    title: 'Basmaflow · Dental clinic software',
    description: 'Appointments, dental charts, billing and WhatsApp reminders for dental clinics, in Arabic, English and French.',
    siteName: 'Basmaflow',
    type: 'website',
  },
}

export const viewport: Viewport = {
  themeColor: '#2563eb',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    // suppressHydrationWarning: the staff app's look (dark, accent) is set on
    // <html> by the script below before React runs.
    <html lang="en" className={`${sans.variable} ${display.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="font-sans antialiased">
        {/* Next places a beforeInteractive script in <head>, ahead of the page:
            a hand-written <head> here broke every nested route. */}
        <Script id="staff-preferences" strategy="beforeInteractive">
          {EARLY_PREFERENCES_SCRIPT}
        </Script>
        <Providers>{children}</Providers>
        <Toaster
          richColors
          position="top-right"
          closeButton
          toastOptions={{
            style: {
              borderRadius: '0.5rem',
              fontFamily: 'var(--font-sans)',
            },
          }}
        />
      </body>
    </html>
  )
}
