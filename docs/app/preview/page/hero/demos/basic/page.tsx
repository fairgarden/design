import type { Metadata } from 'next'
import { HeroBasic } from '@/app/(lib)/page/hero/demos/basic/HeroBasic'

export const metadata: Metadata = { title: 'Hero: basic' }

export default function Page() {
  return <HeroBasic />
}
