import { readRange, type Said } from './comments'

export const COOKIE = 'fgd-review'

/** As much as a cookie holds, with room for its name. */
const MOST_BYTES = 3600

/** What somebody said here, as short as it can be: the words it is on are in the article. */
type Packed = [id: string, date: string, body: string, on: [source: string, first: number, last: number, from: number, to: number] | string]

/** The latest of it that a cookie has room for. */
export function pack(all: readonly Said[]): string {
  let kept = all.map(({ id, day, body, on, answers }): Packed => [id, day[1], body, on ? [on.source, on.first, on.last, on.from, on.to] : (answers ?? '')])
  while (encodeURIComponent(JSON.stringify(kept)).length > MOST_BYTES) kept = kept.slice(1)
  return JSON.stringify(kept)
}

/** What a cookie holds, as far as it is what `pack` wrote: anybody can send another. */
export function unpack(value: string | undefined): Said[] {
  if (!value) return []
  let packed: unknown
  try {
    packed = JSON.parse(value)
  } catch {
    return []
  }
  if (!Array.isArray(packed)) return []
  return packed.flatMap((one): Said[] => {
    if (!Array.isArray(one)) return []
    const [id, date, body, on] = one as unknown[]
    if (typeof id !== 'string' || typeof date !== 'string' || typeof body !== 'string') return []
    const said = { id, author: 'You', day: ['Today', date] as Said['day'], body }
    if (typeof on === 'string') return [{ ...said, answers: on }]
    if (!Array.isArray(on)) return []
    const range = readRange(String(on[0]), Number(on[1]), Number(on[2]), Number(on[3]), Number(on[4]))
    return range ? [{ ...said, on: range }] : []
  })
}
