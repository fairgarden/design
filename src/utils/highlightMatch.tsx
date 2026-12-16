import * as React from 'react'

/**
 * Marks each case-insensitive occurrence of `query` in `label` with the
 * `match` part: weight, never color or fill (P2). Case is folded in
 * `locale` (Turkish İ and ı, say), and a match is marked on the label's own
 * letters even where folding changes a letter's length ("İ" folds to two).
 */
export function highlightMatch(label: string, query: string, className: string, locale?: string) {
  const needle = query.trim().toLocaleLowerCase(locale)
  if (!needle) return label

  // Each folded code unit's letter in the label, so a match maps back to the letters it came from.
  const origin: number[] = []
  let folded = ''
  for (let index = 0; index < label.length; ) {
    const letter = String.fromCodePoint(label.codePointAt(index) ?? 0)
    const lower = letter.toLocaleLowerCase(locale)
    for (let unit = 0; unit < lower.length; unit += 1) origin.push(index)
    folded += lower
    index += letter.length
  }
  // The whole label folded at once keeps context-dependent forms (a final σ); used where its length agrees.
  const whole = label.toLocaleLowerCase(locale)
  const haystack = whole.length === folded.length ? whole : folded
  const letterEnd = (index: number) => index + String.fromCodePoint(label.codePointAt(index) ?? 0).length

  const parts: React.ReactNode[] = []
  let start = 0
  let from = 0
  let found = haystack.indexOf(needle)
  while (found !== -1) {
    const begin = origin[found]
    const end = letterEnd(origin[found + needle.length - 1])
    if (begin >= start) {
      if (begin > start) parts.push(label.slice(start, begin))
      parts.push(
        <mark key={begin} className={className}>
          {label.slice(begin, end)}
        </mark>,
      )
      start = end
    }
    from = found + needle.length
    found = haystack.indexOf(needle, from)
  }
  if (start < label.length) parts.push(label.slice(start))
  return parts
}
