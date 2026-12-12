import type { Metadata } from 'next'
import { MarketingPage } from '@/components/marketing/MarketingPage'
import { CONTACT } from '@/components/marketing/site'

const DESCRIPTION =
  'Basmaflow runs your dental clinic in one place: calendar, dental chart, quotes, invoices and payments, WhatsApp and email reminders, a rooms board and lab cases. In Arabic, English and French.'

export const metadata: Metadata = {
  // Absolute: the home page carries the full name, not the "· Basmaflow" template.
  title: { absolute: 'Basmaflow · Dental clinic software: appointments, charts, billing, WhatsApp reminders' },
  description: DESCRIPTION,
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

/**
 * Structured data: tells search engines that Basmaflow is a company with
 * this logo and contact, and that it makes this web application, so a search
 * for the name shows the right site, logo and description.
 */
const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://basmaflow.com/#organization',
      name: 'Basmaflow',
      url: 'https://basmaflow.com',
      logo: 'https://basmaflow.com/icon.svg',
      email: CONTACT.email,
      contactPoint: [
        { '@type': 'ContactPoint', contactType: 'customer support', email: CONTACT.supportEmail, availableLanguage: ['English', 'Arabic', 'French'] },
      ],
    },
    {
      '@type': 'WebSite',
      '@id': 'https://basmaflow.com/#website',
      name: 'Basmaflow',
      url: 'https://basmaflow.com',
      publisher: { '@id': 'https://basmaflow.com/#organization' },
      inLanguage: ['en', 'ar', 'fr'],
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Basmaflow',
      url: 'https://basmaflow.com',
      applicationCategory: 'BusinessApplication',
      applicationSubCategory: 'Dental practice management software',
      operatingSystem: 'Web browser',
      description: DESCRIPTION,
      inLanguage: ['en', 'ar', 'fr'],
      publisher: { '@id': 'https://basmaflow.com/#organization' },
    },
  ],
}

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        // A fixed object of our own: nothing a visitor typed ends up in it.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA).replace(/</g, '\\u003c') }}
      />
      <MarketingPage />
    </>
  )
}
