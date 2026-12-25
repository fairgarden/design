import type { Metadata } from 'next'
import { DonationPage } from '@/app/(lib)/overview/examples/demos/donation/DonationPage'

export const metadata: Metadata = { title: 'Example pages: A donation' }

export default function Page() {
  return <DonationPage />
}
