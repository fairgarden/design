import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { DockedPanelReview } from '@/app/(lib)/overlays/docked-panel/demos/review/DockedPanelReview'
import { COOKIE, unpack } from '@/app/(lib)/overlays/docked-panel/demos/review/kept'

export const metadata: Metadata = { title: 'Docked Panel: Reviewing an amendment' }

/** The demo with what you said in it from the server, as an app has it: the marks are in the page's HTML. */
export default async function Page() {
  return <DockedPanelReview mine={unpack((await cookies()).get(COOKIE)?.value)} />
}
