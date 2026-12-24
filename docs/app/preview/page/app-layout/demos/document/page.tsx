import type { Metadata } from 'next'
import { AppLayoutDocument } from '@/app/(lib)/page/app-layout/demos/document/AppLayoutDocument'

export const metadata: Metadata = { title: 'App Layout: A document' }

export default function Page() {
  return <AppLayoutDocument />
}
