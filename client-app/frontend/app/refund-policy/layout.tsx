import type { Metadata } from "next";

/** The page is interactive (language switch), so its name and summary for search engines live here. */
export const metadata: Metadata = { title: "Refund and Cancellation Policy", description: "How a dental clinic cancels its Basmaflow subscription and when a payment is refunded.", alternates: { canonical: "/refund-policy" } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
