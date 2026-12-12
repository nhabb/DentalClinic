import type { Metadata } from 'next'
import { MarketingPage } from '@/components/marketing/MarketingPage'

export const metadata: Metadata = {
  title: 'Basmaflow · Dental clinic software: appointments, charts, billing, WhatsApp reminders',
  description:
    'Basmaflow runs your dental clinic in one place: calendar, dental chart, quotes, invoices and payments, WhatsApp and email reminders, a rooms board and lab cases. In Arabic, English and French.',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Basmaflow · Your whole clinic, in one calm flow',
    description:
      'Appointments, dental charts, billing and WhatsApp reminders for dental clinics, in Arabic, English and French.',
    url: '/',
    siteName: 'Basmaflow',
    type: 'website',
  },
}

export default function Home() {
  return <MarketingPage />
}
