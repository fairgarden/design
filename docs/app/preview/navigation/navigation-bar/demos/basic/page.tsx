import type { Metadata } from 'next'
import { NavigationBarBasic } from '@/app/(lib)/navigation/navigation-bar/demos/basic/NavigationBarBasic'

export const metadata: Metadata = { title: 'Navigation Bar: basic' }

export default function Page() {
  return <NavigationBarBasic />
}
