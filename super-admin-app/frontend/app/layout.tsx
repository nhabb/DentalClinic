import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Fraunces } from "next/font/google";
import Script from "next/script";
import { Toaster } from "sonner";
import { EARLY_PREFERENCES_SCRIPT } from "@/lib/preferences-early";
import "./globals.css";

/* Plus Jakarta Sans is the console's one face. Fraunces stays loaded only for
 * the sign-in pages, which ask for it with the font-display class. */
const sans = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap", variable: "--font-sans-stack" });
const display = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display-stack",
  axes: ["SOFT", "WONK"],
  // The italic is only downloaded where it is used (the sign-in headline).
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Basmaflow Console",
  description: "Onboard and monitor every clinic on the platform.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the admin's look (dark, accent) is set on <html>
    // by the script below before React runs.
    <html lang="en" className={`${sans.variable} ${display.variable}`} suppressHydrationWarning>
      <body className="font-sans antialiased">
        {/* Next places a beforeInteractive script in <head>, ahead of the page. */}
        <Script id="console-preferences" strategy="beforeInteractive">
          {EARLY_PREFERENCES_SCRIPT}
        </Script>
        {children}
        <Toaster
          richColors
          position="top-right"
          closeButton
          toastOptions={{ style: { borderRadius: "0.5rem", fontFamily: "var(--font-sans)" } }}
        />
      </body>
    </html>
  );
}
