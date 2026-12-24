import type { Metadata } from 'next'
import { AppLayoutPending } from '@/app/(lib)/page/app-layout/demos/pending/AppLayoutPending'

export const metadata: Metadata = { title: 'App Layout: The next page on its way' }

export default function Page() {
  return <AppLayoutPending />
}
