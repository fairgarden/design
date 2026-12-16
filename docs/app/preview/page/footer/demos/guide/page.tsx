import type { Metadata } from 'next'
import { FooterGuide } from '@/app/(lib)/page/footer/demos/guide/FooterGuide'

export const metadata: Metadata = { title: 'Footer: Field guide footer' }

export default function Page() {
  return <FooterGuide />
}
