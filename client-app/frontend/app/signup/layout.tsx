import type { Metadata } from "next";

/** The sign-up page is interactive, so its name and summary for search engines live here. */
export const metadata: Metadata = { title: "Start your free trial", description: "Start a 14-day free trial of Basmaflow for your dental clinic: appointments, dental charts, billing and WhatsApp reminders. No card needed.", alternates: { canonical: "/signup" } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
