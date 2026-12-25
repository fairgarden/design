import type { Metadata } from 'next'
import { AppLayoutBasic } from '@/app/(lib)/page/app-layout/demos/basic/AppLayoutBasic'

export const metadata: Metadata = { title: 'App Layout: basic' }

export default function Page() {
  return <AppLayoutBasic />
}
