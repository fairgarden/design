import type { Metadata } from 'next'
import { AppLayoutStep } from '@/app/(lib)/page/app-layout/demos/step/AppLayoutStep'

export const metadata: Metadata = { title: 'App Layout: A step' }

export default function Page() {
  return <AppLayoutStep />
}
