import type { Metadata } from 'next'
import { ClientProvider } from '@fairgarden/design/utils/ClientProvider'
import { EarlyCases } from './EarlyCases'

export const metadata: Metadata = { title: 'Early answers', robots: { index: false, follow: false } }

/** What no demo shows: every control filled in before the page has its script (test.ts), as on a slow phone. It isn't linked from the docs. */
export default function Page() {
  return (
    <ClientProvider locale="en-US">
      <EarlyCases />
    </ClientProvider>
  )
}
