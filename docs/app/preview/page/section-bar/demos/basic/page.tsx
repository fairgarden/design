import type { Metadata } from 'next'
import { SectionBarBasic } from '@/app/(lib)/page/section-bar/demos/basic/SectionBarBasic'

export const metadata: Metadata = { title: 'Section Bar: basic' }

export default function Page() {
  return <SectionBarBasic />
}
