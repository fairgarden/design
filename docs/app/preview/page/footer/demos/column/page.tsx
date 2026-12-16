import type { Metadata } from 'next'
import { FooterColumn } from '@/app/(lib)/page/footer/demos/column/FooterColumn'

export const metadata: Metadata = { title: 'Footer: Newsletter column, ruled and minimal' }

export default function Page() {
  return <FooterColumn />
}
