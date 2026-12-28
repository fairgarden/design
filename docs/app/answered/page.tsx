import type { Metadata } from 'next'
import { ClientProvider } from '@fairgarden/design/utils/ClientProvider'
import { AnsweredCases } from './AnsweredCases'

export const metadata: Metadata = { title: 'Answers from the server', robots: { index: false, follow: false } }

/** What no demo shows: forms that are submitted again while the server's old answer still stands at a field (test.ts). It isn't linked from the docs. */
export default function Page() {
  return (
    <ClientProvider locale="en-US">
      <AnsweredCases />
    </ClientProvider>
  )
}
