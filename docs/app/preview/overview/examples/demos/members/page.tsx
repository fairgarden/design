import type { Metadata } from 'next'
import { MembersPage } from '@/app/(lib)/overview/examples/demos/members/MembersPage'

export const metadata: Metadata = { title: 'Example pages: A list somebody keeps' }

export default function Page() {
  return <MembersPage />
}
