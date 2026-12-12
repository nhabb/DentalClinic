import type { Metadata } from "next";

/** Reached from one-time links: named for the tab, kept out of search results. */
export const metadata: Metadata = { title: "Set your password", robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
