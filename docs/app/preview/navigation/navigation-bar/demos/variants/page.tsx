import type { Metadata } from 'next'
import { NavigationBarVariants } from '@/app/(lib)/navigation/navigation-bar/demos/variants/NavigationBarVariants'

export const metadata: Metadata = { title: 'Navigation Bar: Ruled, masthead and compact' }

export default function Page() {
  return <NavigationBarVariants />
}
