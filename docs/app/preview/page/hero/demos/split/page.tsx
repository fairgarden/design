import type { Metadata } from 'next'
import { HeroSplit } from '@/app/(lib)/page/hero/demos/split/HeroSplit'

export const metadata: Metadata = { title: 'Hero: Split photo' }

export default function Page() {
  return <HeroSplit />
}
