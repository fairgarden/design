import type { Metadata } from 'next'
import { NotFoundPage } from '@/app/(lib)/overview/examples/demos/not-found/NotFoundPage'

export const metadata: Metadata = { title: 'Example pages: Page not found' }

export default function Page() {
  return <NotFoundPage />
}
