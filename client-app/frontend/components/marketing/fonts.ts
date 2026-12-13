import { IBM_Plex_Sans_Arabic } from "next/font/google";

/* Fraunces and Plus Jakarta Sans carry no Arabic glyphs, so the Arabic page
 * would fall back to whatever the device has. IBM Plex Sans Arabic matches
 * Jakarta's open, even rhythm. Applied by `.marketing:lang(ar)` in
 * globals.css, so only the public website, the sign-in pages and the legal
 * pages use it, in Arabic. */
export const arabicFont = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-arabic-stack",
});
