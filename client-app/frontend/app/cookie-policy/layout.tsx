import type { Metadata } from "next";

/** The page is interactive (language switch), so its name and summary for search engines live here. */
export const metadata: Metadata = { title: "Cookie Policy", description: "The cookies and browser storage Basmaflow uses, and the choice you have.", alternates: { canonical: "/cookie-policy" } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
