import type { Metadata } from 'next'
import { SignInPage } from '@/app/(lib)/overview/examples/demos/sign-in/SignInPage'

export const metadata: Metadata = { title: 'Example pages: Signing in' }

export default function Page() {
  return <SignInPage />
}
