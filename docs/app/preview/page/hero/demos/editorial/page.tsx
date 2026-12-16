import type { Metadata } from 'next'
import { HeroEditorial } from '@/app/(lib)/page/hero/demos/editorial/HeroEditorial'

export const metadata: Metadata = { title: 'Hero: Editorial and the media hero' }

export default function Page() {
  return <HeroEditorial />
}
