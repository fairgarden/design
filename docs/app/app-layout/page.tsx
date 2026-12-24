import type { Metadata } from 'next'
import { Ground } from '@fairgarden/design/foundations/ground'
import { Cases, type HeaderCase } from './Cases'

export const metadata: Metadata = { title: 'App Layout: cases', robots: { index: false, follow: false } }

/**
 * What no demo shows of the App Layout (test.ts): a page with everything in
 * it that shows through a hidden ancestor, a stand-in taller than the
 * window, a footer, other headers. In a page ground of its own, as an app's
 * body is. It isn't linked from the docs.
 */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { header, footer, tall, contents } = await searchParams
  return (
    <Ground preset="paper" render={<div />}>
      <Cases header={(header ?? 'bar') as HeaderCase} footer={footer !== undefined} tall={tall !== undefined} contents={contents !== undefined} />
    </Ground>
  )
}
