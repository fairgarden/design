import type { Metadata } from 'next'
import { DocsLayoutBasic } from '@/app/(lib)/page/docs-layout/demos/basic/DocsLayoutBasic'

export const metadata: Metadata = { title: 'Docs Layout: basic' }

export default function Page() {
  return <DocsLayoutBasic />
}
