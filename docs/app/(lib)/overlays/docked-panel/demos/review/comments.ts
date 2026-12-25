import type { TextRange } from '@fairgarden/design/content/annotated-text'
import { rowText } from '@fairgarden/design/content/text-diff'
import { articleBy } from './amendment'

/** Something somebody said: of some words, or in answer to another. */
export interface Said {
  id: string
  author: string
  /** The day, as it is written and as a machine reads it. */
  day: [words: string, date: string]
  body: string
  /** The words it is on: an article is a range's `source`. */
  on?: TextRange
  /** The comment it answers. */
  answers?: string
}

/** The most somebody can say at once. */
export const MOST = 240

/** The words of a range, read from the article and not from whoever sent it; or nothing, where it has none there. */
export function readRange(source: string, first: number, last: number, from: number, to: number): TextRange | undefined {
  const rows = articleBy(source)?.rows
  if (!rows || ![first, last, from, to].every((one) => Number.isInteger(one) && one >= 0)) return undefined
  if (last < first || last >= rows.length) return undefined
  if (from >= rowText(rows[first]).length || to > rowText(rows[last]).length || (first === last && to <= from)) return undefined
  // As the amendment has them, without what it strikes out.
  const words = rows
    .slice(first, last + 1)
    .map((row, index) => {
      let seen = 0
      const [begin, end] = [index === 0 ? from : 0, index === last - first ? to : Infinity]
      return (row.type === 'changed' ? row.segments : [row])
        .map(({ type, text }) => {
          const part = text.slice(Math.max(0, begin - seen), Math.max(0, end - seen))
          seen += text.length
          return type === 'deleted' ? '' : part
        })
        .join('')
        .trim()
    })
    .join('\n\n')
  return { source, first, last, from, to, words }
}

/** All of one paragraph. */
export const paragraphRange = (source: string, paragraph: number) => {
  const row = articleBy(source)?.rows[paragraph]
  return row && readRange(source, paragraph, paragraph, 0, rowText(row).length)
}

/** Some words of a paragraph, from the first of one phrase to the last of another after it. */
function wordsIn(source: string, paragraph: number, start: string, end = start): TextRange {
  const text = rowText(articleBy(source)!.rows[paragraph])
  const from = text.indexOf(start)
  return readRange(source, paragraph, paragraph, from, text.indexOf(end, from) + end.length)!
}

/** What was said before anybody opened the demo. */
export const firstSaid: Said[] = [
  {
    id: 'comment-notice',
    author: 'Ana Díaz',
    day: ['March 9', '2027-03-09'],
    body: 'Seven days is short for people who work weekends. Could we say ten?',
    on: wordsIn('article-4', 2, 'every director', 'days'),
  },
  {
    id: 'comment-notice-answer',
    author: 'Maya Ortiz',
    day: ['March 10', '2027-03-10'],
    body: 'Email arrives the same day, so seven leaves everyone more time than ten did by mail.',
    answers: 'comment-notice',
  },
  {
    id: 'comment-remote',
    author: 'Nora Kim',
    day: ['March 11', '2027-03-11'],
    body: 'Does somebody who drops off the call still count?',
    on: wordsIn('article-4', 3, 'counts toward the quorum'),
  },
  {
    id: 'comment-hours',
    author: 'Sam Lee',
    day: ['March 11', '2027-03-11'],
    body: 'Who keeps count of the hours?',
    on: wordsIn('article-5', 0, 'A member who gives twelve hours of work pays half.'),
  },
]
