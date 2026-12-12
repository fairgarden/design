import type { Metadata } from 'next'
import { GuidelinesApp } from '@/app/(lib)/overview/guidelines/demos/work-days/GuidelinesApp'

export const metadata: Metadata = { title: "Usage guidelines: An app's page" }

export default function Page() {
  return <GuidelinesApp />
}
