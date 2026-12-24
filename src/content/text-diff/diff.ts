/*
 * The comparison behind Text Diff (§12.23) [D215]: two texts as rows of
 * paragraphs, each row unchanged, changed (word by word), deleted or
 * inserted. Paragraphs are compared first, then the words of each changed
 * pair, so a long document stays fast and a change never reaches across a
 * paragraph it doesn't touch.
 *
 * Words are found by a fixed pattern, never Intl.Segmenter, so the server and
 * the browser split a text alike: letters and digits (with an inner
 * apostrophe) make one word, a run of white space one, every other mark one;
 * Han, Hiragana and Katakana, written without spaces, count each character
 * as a word.
 */

/** A stretch of text that is in both versions, only the old one, or only the new one. */
export interface TextDiffSegment {
  type: 'equal' | 'deleted' | 'inserted'
  text: string
}

/** One paragraph of the comparison, as both versions have it. */
export type TextDiffRow =
  | { type: 'equal'; text: string }
  | {
      type: 'changed'
      /** The paragraph in order: kept, deleted and inserted words, each deletion before its insertion. */
      segments: readonly TextDiffSegment[]
    }
  | { type: 'deleted'; text: string }
  | { type: 'inserted'; text: string }

/**
 * The words of a row. By default all that is seen of it, in order: what is
 * kept, taken out and put in. A TextMark's `from` and `to`, and a TextRange's,
 * count the characters of that. For words to say or to quote, `before` or
 * `after` gives the paragraph as that version has it, empty where it lacks it.
 */
export function rowText(row: TextDiffRow, version?: 'before' | 'after'): string {
  const left = version === 'before' ? 'inserted' : version === 'after' ? 'deleted' : undefined
  const segments: readonly TextDiffSegment[] = row.type === 'changed' ? row.segments : [row]
  return segments.map(({ type, text }) => (type === left ? '' : text)).join('')
}

type Op = { type: 'equal'; a: number; b: number } | { type: 'deleted'; a: number } | { type: 'inserted'; b: number }

/** Beyond this many items a pair is shown as replaced outright, which is quicker than comparing it. */
const LIMIT = 20000

/**
 * Beyond this many edits a pair is shown as replaced outright: a pair that
 * far apart is a rewrite, and the search's memory grows with the square of
 * the edits (about 16 MB here), which a server comparing pasted bylaws must
 * bound.
 */
const MAX_EDITS = 2000

/**
 * The shortest edit from `a` to `b` (Myers' O(ND) algorithm), over what is
 * left once a shared start and end are set aside.
 */
function compare<T>(a: readonly T[], b: readonly T[]): Op[] {
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1
  let endA = a.length
  let endB = b.length
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1
    endB -= 1
  }

  const head: Op[] = []
  for (let i = 0; i < start; i += 1) head.push({ type: 'equal', a: i, b: i })
  const tail: Op[] = []
  for (let i = 0; i < a.length - endA; i += 1) tail.push({ type: 'equal', a: endA + i, b: endB + i })

  const n = endA - start
  const m = endB - start
  const middle: Op[] = []
  const replaced = () => {
    for (let i = 0; i < n; i += 1) middle.push({ type: 'deleted', a: start + i })
    for (let j = 0; j < m; j += 1) middle.push({ type: 'inserted', b: start + j })
    return [...head, ...middle, ...tail]
  }
  if (n + m > LIMIT) return replaced()

  const max = n + m
  const offset = max + 1
  const v = new Int32Array(2 * max + 3)
  // Each round keeps only the diagonals the way back reads from it, -d - 1 to d + 1: O(D²) memory, not O(D × (N + M)).
  const trace: Int32Array[] = []
  search: for (let d = 0; d <= max; d += 1) {
    if (d > MAX_EDITS) return replaced()
    trace.push(v.slice(offset - d - 1, offset + d + 2))
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1]) ? v[offset + k + 1] : v[offset + k - 1] + 1
      let y = x - k
      while (x < n && y < m && a[start + x] === b[start + y]) {
        x += 1
        y += 1
      }
      v[offset + k] = x
      if (x >= n && y >= m) break search
    }
  }

  let x = n
  let y = m
  for (let d = trace.length - 1; d >= 0; d -= 1) {
    const band = trace[d]
    // Diagonal k of round d's band.
    const at = (diagonal: number) => band[diagonal + d + 1]
    const k = x - y
    const previousK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1
    const previousX = at(previousK)
    const previousY = previousX - previousK
    while (x > previousX && y > previousY) {
      x -= 1
      y -= 1
      middle.push({ type: 'equal', a: start + x, b: start + y })
    }
    if (d > 0) {
      if (x === previousX) middle.push({ type: 'inserted', b: start + previousY })
      else middle.push({ type: 'deleted', a: start + previousX })
    }
    x = previousX
    y = previousY
  }
  middle.reverse()
  return [...head, ...middle, ...tail]
}

const WORD =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|(?:(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])[\p{L}\p{N}\p{M}])+(?:['’](?:(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])[\p{L}\p{N}\p{M}])+)*|\s+|[^\s]/gu

function words(text: string): string[] {
  return text.match(WORD) ?? []
}

/** The paragraphs of a text: blocks between blank lines, line ends normalized. */
function paragraphs(text: string): string[] {
  const normalized = text.replace(/\r\n?/g, '\n').trim()
  return normalized === '' ? [] : normalized.split(/\n[ \t]*\n\s*/)
}

/**
 * Words compared within one paragraph, as segments. White space alone
 * between two changes joins them, so a rewritten phrase reads as one
 * deletion and one insertion rather than a word-by-word alternation.
 */
function compareWords(before: string, after: string): TextDiffSegment[] {
  const a = words(before)
  const b = words(after)
  const raw: TextDiffSegment[] = compare(a, b).map((op) =>
    op.type === 'inserted' ? { type: 'inserted', text: b[op.b] } : { type: op.type, text: a[op.a] }
  )

  // Merge neighbours of a kind, then fold lone white space between changes into both sides.
  const merged: TextDiffSegment[] = []
  for (const segment of raw) {
    const last = merged[merged.length - 1]
    if (last?.type === segment.type) last.text += segment.text
    else merged.push({ ...segment })
  }
  const segments: TextDiffSegment[] = []
  let deleted = ''
  let inserted = ''
  const flush = () => {
    if (deleted) segments.push({ type: 'deleted', text: deleted })
    if (inserted) segments.push({ type: 'inserted', text: inserted })
    deleted = ''
    inserted = ''
  }
  merged.forEach((segment, index) => {
    if (segment.type === 'deleted') deleted += segment.text
    else if (segment.type === 'inserted') inserted += segment.text
    else {
      const between = index > 0 && index < merged.length - 1 && (deleted || inserted)
      if (between && /^\s+$/.test(segment.text)) {
        deleted += segment.text
        inserted += segment.text
        return
      }
      flush()
      segments.push(segment)
    }
  })
  flush()
  return segments
}

/**
 * Compares `before` with `after`, paragraph by paragraph and then word by
 * word: what Text Diff shows, for an app that wants the changes themselves
 * (to count them, say). A paragraph replaced in place is one changed row;
 * paragraphs added or removed around it are their own rows.
 */
export function diffText(before: string, after: string): TextDiffRow[] {
  const a = paragraphs(before)
  const b = paragraphs(after)
  const rows: TextDiffRow[] = []
  let removed: string[] = []
  let added: string[] = []
  const flush = () => {
    const pairs = Math.min(removed.length, added.length)
    for (let i = 0; i < pairs; i += 1) rows.push({ type: 'changed', segments: compareWords(removed[i], added[i]) })
    for (const text of removed.slice(pairs)) rows.push({ type: 'deleted', text })
    for (const text of added.slice(pairs)) rows.push({ type: 'inserted', text })
    removed = []
    added = []
  }
  for (const op of compare(a, b)) {
    if (op.type === 'deleted') removed.push(a[op.a])
    else if (op.type === 'inserted') added.push(b[op.b])
    else {
      flush()
      rows.push({ type: 'equal', text: a[op.a] })
    }
  }
  flush()
  return rows
}
