'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { MOST, readRange, type Said } from './comments'
import { COOKIE, pack, unpack } from './kept'

/** Stands in for an app's own database: what you say is kept in a cookie, for you alone and for a day. */
export async function postComment(form: FormData): Promise<Said[]> {
  const jar = await cookies()
  const mine = unpack(jar.get(COOKIE)?.value)
  const body = String(form.get('body') ?? '').trim().slice(0, MOST)
  const answers = form.get('answers')
  const [first, last, from, to] = ['first', 'last', 'from', 'to'].map((name) => Number(form.get(name) ?? Number.NaN))
  const on = answers === null ? readRange(String(form.get('source')), first, last, from, to) : undefined
  if (body === '' || (answers === null && !on)) return mine
  const said: Said = {
    id: `comment-${Date.now().toString(36)}`,
    author: 'You',
    day: ['Today', new Date().toISOString().slice(0, 10)],
    body,
    ...(on ? { on } : { answers: String(answers).slice(0, 40) }),
  }
  const all = [...mine, said]
  jar.set(COOKIE, pack(all), { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 24 * 60 * 60 })
  return all
}

/** The same for a form the browser posts by itself, which then goes to what was said. */
export async function postAndReturn(page: string, form: FormData) {
  const all = await postComment(form)
  redirect(`${page}#${all.at(-1)?.id ?? 'said'}`)
}
