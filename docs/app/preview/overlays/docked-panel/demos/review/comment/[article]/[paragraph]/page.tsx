import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { paragraphRange } from '@/app/(lib)/overlays/docked-panel/demos/review/comments'
import { CommentPage } from '@/app/(lib)/overlays/docked-panel/demos/review/CommentPage'

export const metadata: Metadata = { title: 'Docked Panel: Comment on a paragraph' }

export default async function Page({ params }: { params: Promise<{ article: string; paragraph: string }> }) {
  const { article, paragraph } = await params
  const index = Number(paragraph) - 1
  if (!paragraphRange(article, index)) notFound()
  return <CommentPage source={article} paragraph={index} at="/preview/overlays/docked-panel/demos/review" />
}
