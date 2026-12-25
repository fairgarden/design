import type { Metadata } from 'next'
import { FooterBasic } from '@/app/(lib)/page/footer/demos/basic/FooterBasic'

export const metadata: Metadata = { title: 'Footer: basic' }

export default function Page() {
  return <FooterBasic />
}
