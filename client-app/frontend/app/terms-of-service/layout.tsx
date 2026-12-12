import type { Metadata } from "next";

/** The page is interactive (language switch), so its name and summary for search engines live here. */
export const metadata: Metadata = { title: "Terms of Service", description: "The terms between Basmaflow and the dental clinics that subscribe to it.", alternates: { canonical: "/terms-of-service" } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
