import { HomeForLanguage } from '@/components/marketing/seo/HomeForLanguage'
import { homeMetadata } from '@/components/marketing/seo/metadata'

export const metadata = homeMetadata('en')

export default function Home() {
  return <HomeForLanguage language="en" />
}
