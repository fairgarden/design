import type { Metadata } from 'next'
import { ParityPage } from '../parity'
import { cases } from './cases'

export const metadata: Metadata = { title: 'Parity: Membership Card', robots: { index: false, follow: false } }

/** The web side of the Membership Card parity cases (../parity.tsx). */
export default function Page() {
  return <ParityPage cases={cases} />
}
