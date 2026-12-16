import type { Metadata } from 'next'
import { HeroStacked } from '@/app/(lib)/page/hero/demos/stacked/HeroStacked'

export const metadata: Metadata = { title: 'Hero: C, stacked' }

export default function Page() {
  return <HeroStacked />
}
