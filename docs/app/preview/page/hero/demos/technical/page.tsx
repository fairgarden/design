import type { Metadata } from 'next'
import { HeroTechnical } from '@/app/(lib)/page/hero/demos/technical/HeroTechnical'

export const metadata: Metadata = { title: 'Hero: Technical' }

export default function Page() {
  return <HeroTechnical />
}
