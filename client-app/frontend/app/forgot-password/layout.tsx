import type { Metadata } from "next";

/** A step of signing in: named for the tab, kept out of search results. */
export const metadata: Metadata = { title: "Forgot your password?", robots: { index: false, follow: true } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
