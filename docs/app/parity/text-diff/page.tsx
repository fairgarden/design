import type { Metadata } from 'next'
import { ParityPage } from '../parity'
import { cases } from './cases'

export const metadata: Metadata = { title: 'Parity: Text Diff', robots: { index: false, follow: false } }

/** The web side of the Text Diff parity cases (../parity.tsx). */
export default function Page() {
  return <ParityPage cases={cases} />
}
