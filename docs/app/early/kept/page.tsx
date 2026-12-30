import type { Metadata } from 'next'
import { ClientProvider } from '@fairgarden/design/utils/ClientProvider'
import { KeptCases } from './KeptCases'

export const metadata: Metadata = { title: 'Kept answers', robots: { index: false, follow: false } }

/** What no demo shows: choices an app knows only in the browser, names from a Field, and boxes a browser gives back (../test.ts). It isn't linked from the docs. */
export default function Page() {
  return (
    <ClientProvider locale="en-US">
      <KeptCases />
    </ClientProvider>
  )
}
