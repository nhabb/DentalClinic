import type { Metadata } from "next";

/** The sign-in page is interactive, so its name and summary for search engines live here. */
export const metadata: Metadata = { title: "Sign in", description: "Sign in to Basmaflow, the software for your dental clinic.", alternates: { canonical: "/login" } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
