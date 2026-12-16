import type { Metadata } from 'next'
import { HeroIllustrated } from '@/app/(lib)/page/hero/demos/illustrated/HeroIllustrated'

export const metadata: Metadata = { title: 'Hero: Illustrated' }

export default function Page() {
  return <HeroIllustrated />
}
