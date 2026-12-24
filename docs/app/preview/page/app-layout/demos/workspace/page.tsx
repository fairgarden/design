import type { Metadata } from 'next'
import { AppLayoutWorkspace } from '@/app/(lib)/page/app-layout/demos/workspace/AppLayoutWorkspace'

export const metadata: Metadata = { title: 'App Layout: A page of an app' }

export default function Page() {
  return <AppLayoutWorkspace />
}
