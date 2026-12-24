/*
 * Which words of a text are marked, and the text cut up by them (§12.29)
 * [D279]. No component and no JavaScript of its own: a server uses it as the
 * browser does, so a highlight is in the page's first HTML.
 *
 * Words are found by counting characters (UTF-16 units, as a string's
 * `length` has them) into a paragraph's text as the app wrote it.
 */

/** One of the two versions a Text Diff draws as one: the words it had, or the words it has now. */
export type MarkSide = 'before' | 'after'

/** Some words of a text that are marked: a comment's, a search's. */
export interface TextMark {
  /** What it is of: a comment's id. Several marks can be on the same words. */
  id: string
  /** The paragraph it begins in, counted from 0. */
  first: number
  /** The paragraph it ends in. */
  last: number
  /** How many characters into the first it begins. Default: at its start. */
  from?: number
  /** How many into the last it ends. Default: at its end. */
  to?: number
  /**
   * In a Text Diff, the one version it is of, for something said of a
   * paragraph before it was drawn together with what replaces it: only that
   * version's words are marked, and what the other has between them is not.
   * `from` and `to` still count both. A list has one for each of its
   * paragraphs, where they differ. Default: whatever is in the range.
   */
  side?: MarkSide | readonly MarkSide[]
  /**
   * The `id` of the element that says more: the comment. Written as
   * `aria-details` where the mark begins, for the screen readers that say so.
   */
  details?: string
}

/** A stretch of a text with the same marks over all of it. */
export interface MarkPiece {
  text: string
  /** The ids of the marks over it, in the order given; none, for the text between. */
  marks: readonly string[]
  /** A mark begins here. */
  starts: boolean
  /** A mark ends here. */
  ends: boolean
  /** The `details` of the marks that begin here. */
  details: readonly string[]
}

/** Where a text is in its paragraph, for `splitMarks`. */
export interface TextPlace {
  /** The paragraph it is in, counted from 0. Default 0. */
  paragraph?: number
  /** How many characters of the paragraph come before it. Default 0. */
  offset?: number
  /** How long the whole paragraph is. Default: up to the end of this text. */
  length?: number
}

/**
 * Cuts a text wherever a mark begins or ends. Marks that overlap never nest:
 * each piece names every mark over it. For a paragraph an app draws in
 * several parts (bold, a link), call it for each part with the `offset` of
 * that part and the paragraph's `length`.
 */
export function splitMarks(text: string, marks: readonly TextMark[], place: TextPlace = {}): MarkPiece[] {
  const { paragraph = 0, offset = 0, length = offset + text.length } = place
  if (text === '') return []
  const [begin, end] = [offset, offset + text.length]
  const here = marks.flatMap(({ id, first, last, from = 0, to = Infinity, details }) => {
    if (paragraph < first || paragraph > last) return []
    const span = {
      id,
      details,
      from: paragraph === first ? Math.max(0, from) : 0,
      to: paragraph === last ? Math.min(to, length) : length,
      starts: paragraph === first,
      ends: paragraph === last,
    }
    return span.from < span.to && span.from < end && span.to > begin ? [span] : []
  })
  const cuts = new Set([begin, end])
  for (const { from, to } of here) {
    if (from > begin) cuts.add(from)
    if (to < end) cuts.add(to)
  }
  const at = [...cuts].sort((one, other) => one - other)
  return at.slice(0, -1).map((from, index) => {
    const to = at[index + 1]
    const over = here.filter((span) => span.from <= from && span.to >= to)
    const begun = over.filter((span) => span.starts && span.from === from)
    return {
      text: text.slice(from - offset, to - offset),
      marks: over.map(({ id }) => id),
      starts: begun.length > 0,
      ends: over.some((span) => span.ends && span.to === to),
      details: begun.flatMap(({ details }) => (details === undefined ? [] : [details])),
    }
  })
}
