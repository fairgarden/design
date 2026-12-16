import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { diffText, TextDiff } from '../src/content/text-diff/index.ts'

/** A row as a line of text: [-deleted-] and {+inserted+}. */
const show = (row) =>
  row.type === 'changed'
    ? row.segments.map((s) => (s.type === 'equal' ? s.text : s.type === 'deleted' ? `[-${s.text}-]` : `{+${s.text}+}`)).join('')
    : `${row.type}: ${row.text}`

test('paragraphs are compared first, then the words of each changed pair', () => {
  const rows = diffText(
    'The board meets monthly.\n\nDues are $20.\n\nOld rule.',
    'The board of directors meets quarterly.\n\nDues are $25 per year.\n\nNew rule one.\n\nNew rule two.'
  ).map(show)
  assert.deepEqual(rows, [
    'The board {+of directors +}meets [-monthly-]{+quarterly+}.',
    'Dues are $[-20-]{+25 per year+}.',
    '[-Old-]{+New+} rule{+ one+}.',
    'inserted: New rule two.',
  ])
})

test('white space alone between two changes joins them into one deletion and one insertion', () => {
  assert.deepEqual(diffText('meets every first Monday', 'meets on the last Friday').map(show), [
    'meets [-every first Monday-]{+on the last Friday+}',
  ])
})

test('unchanged, empty and spaceless texts', () => {
  assert.deepEqual(diffText('Same.\n\nSame too.', 'Same.\n\nSame too.').map(show), ['equal: Same.', 'equal: Same too.'])
  assert.deepEqual(diffText('', 'Only new.').map(show), ['inserted: Only new.'])
  assert.deepEqual(diffText('Gone.', '').map(show), ['deleted: Gone.'])
  // Chinese has no spaces: each character is a word.
  assert.deepEqual(diffText('理事会每月开会。', '理事会每季度开会。').map(show), ['理事会每[-月-]{+季度+}开会。'])
  // Windows line ends read as Unix ones.
  assert.deepEqual(diffText('A.\r\n\r\nB.', 'A.\n\nB.').map(show), ['equal: A.', 'equal: B.'])
})

const words = { deletedLabel: 'Deleted:', insertedLabel: 'Inserted:' }

test('a redline names each change for assistive technology', () => {
  const html = render(h(TextDiff, { before: 'Dues are $20.', after: 'Dues are $25.', ...words }))
  assert.match(html, /<del class="[^"]*">.*Deleted:.*20<\/del>/)
  assert.match(html, /<ins class="[^"]*">.*Inserted:.*25<\/ins>/)
})

test('split rows name each version, and a missing side is an empty cell', () => {
  const html = render(
    h(TextDiff, { kind: 'split', before: 'Kept.', after: 'Kept.\n\nAdded.', beforeLabel: 'In force', afterLabel: 'As amended', ...words })
  )
  // The head (hidden from assistive technology) and the kept row's two cells name the versions.
  assert.equal(html.match(/In force/g)?.length, 2)
  assert.equal(html.match(/As amended/g)?.length, 3)
  assert.match(html, /aria-hidden="true"><\/div>/)
})

test('unchanged stretches beyond the context fold, with the count in their label', () => {
  const before = Array.from({ length: 8 }, (_, i) => `Section ${i + 1}.`).join('\n\n')
  const after = before.replace('Section 8.', 'Section 8, as amended.')
  const html = render(h(TextDiff, { before, after, context: 1, unchangedLabel: (count) => `Show ${count} unchanged`, ...words }))
  assert.match(html, /Show 6 unchanged/)
  // Folded paragraphs stay in the page, for find in page and for print.
  assert.match(html, /Section 1\./)
})

/** Both versions, rebuilt from the comparison's rows. */
function rebuild(rows) {
  const side = (keep) =>
    rows
      .map((row) => {
        if (row.type === 'equal') return row.text
        if (row.type === 'changed') return row.segments.filter((segment) => segment.type === 'equal' || segment.type === keep).map((segment) => segment.text).join('')
        return row.type === keep ? row.text : null
      })
      .filter((text) => text != null)
      .join('\n\n')
  return { before: side('deleted'), after: side('inserted') }
}

test('the comparison rebuilds both versions exactly, change after change', () => {
  let seed = 7
  const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  const words = Array.from({ length: 600 }, (_, index) => `w${index % 41}`)
  for (let round = 0; round < 20; round += 1) {
    const after = words.flatMap((word) => (random() < 0.1 ? [] : random() < 0.1 ? [word, `n${round}`] : random() < 0.1 ? [`r${round}`] : [word]))
    const rows = diffText(words.join(' '), after.join(' '))
    assert.deepEqual(rebuild(rows), { before: words.join(' '), after: after.join(' ') })
  }
})

test('a paragraph rewritten past the edit bound is replaced outright, quickly and in bounded memory', () => {
  const words = Array.from({ length: 5000 }, (_, index) => `w${index % 97}`)
  const after = words.map((word, index) => (index % 10 < 3 ? `x${index}` : word))
  const started = performance.now()
  const rows = diffText(words.join(' '), after.join(' '))
  assert.ok(performance.now() - started < 2000)
  assert.deepEqual(rebuild(rows), { before: words.join(' '), after: after.join(' ') })
})
