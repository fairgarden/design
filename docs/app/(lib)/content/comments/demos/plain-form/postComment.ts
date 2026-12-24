'use server'

export interface Posted {
  comments: string[]
  /** What the box starts with: words that were not taken go back to whoever wrote them. */
  words: string
  error?: string
}

/** Stands in for an app's own: it answers with every comment there is. */
export async function postComment({ comments }: Posted, form: FormData): Promise<Posted> {
  const words = String(form.get('body') ?? '').trim()
  if (words === '') return { comments, words: '', error: 'Write your comment first.' }
  if (words.length > 400) return { comments, words, error: 'Keep it under 400 characters.' }
  return { comments: [...comments, words], words: '' }
}
