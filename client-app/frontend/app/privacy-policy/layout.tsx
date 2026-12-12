import type { Metadata } from "next";

/** The page is interactive (language switch), so its name and summary for search engines live here. */
export const metadata: Metadata = { title: "Privacy Policy", description: "What information Basmaflow handles for dental clinics and their patients, why, and how it is protected.", alternates: { canonical: "/privacy-policy" } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
