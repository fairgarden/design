import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ClientProvider } from '@fairgarden/design/utils/ClientProvider'
import { CommentingCases } from '../CommentingCases'
import { names, type CaseName } from '../names'

export const metadata: Metadata = { title: 'Commenting', robots: { index: false, follow: false } }

export const dynamicParams = false
export const generateStaticParams = () => names.map((name) => ({ name }))

/** What no demo shows of commenting: forms that close as they post or are refused, more than one text or panel, an editor (../test.ts). It isn't linked from the docs. */
export default async function Page({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  if (!names.includes(name as CaseName)) notFound()
  return (
    <ClientProvider locale="en-US">
      <CommentingCases name={name as CaseName} />
    </ClientProvider>
  )
}
