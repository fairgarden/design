import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { MarginNote, MarginNotes } from '../src/content/annotated-text/index.ts'
import { diffText, rowText, TextDiff } from '../src/content/text-diff/index.ts'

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

/** A redline's markup as a line of text: what is only read out left aside, a mark in [], a deletion in {- -}, an insertion in {+ +}. */
const redline = (html) =>
  html
    .replace(/<span[^>]*data-fgd-aside[^>]*>.*?<\/span>/g, '')
    .replace(/<mark data-fgd-marks="([^"]*)"[^>]*>(.*?)<\/mark>/g, '[$1|$2]')
    .replace(/<del[^>]*>(.*?)<\/del>/g, '{-$1-}')
    .replace(/<ins[^>]*>(.*?)<\/ins>/g, '{+$1+}')
    .replace(/<[^>]+>/g, '')

const dues = { before: 'The dues are $20 a year.', after: 'The dues are $25 a year.' }
const [duesRow] = diffText(dues.before, dues.after)

test('marks count a row as it is seen, and run on through its changes', () => {
  assert.equal(rowText(duesRow), 'The dues are $2025 a year.')
  const mark = (from, to) => redline(render(h(TextDiff, { ...dues, ...words, marks: [{ id: 'a', first: 0, last: 0, from, to }], markLabel: null })))
  // "are $20", "$20" and its replacement, and all of it.
  assert.equal(mark(9, 16), 'The dues [a|are $]{-[a|20]-}{+25+} a year.')
  assert.equal(mark(13, 18), 'The dues are [a|$]{-[a|20]-}{+[a|25]+} a year.')
  assert.equal(mark(undefined, undefined), '[a|The dues are $]{-[a|20]-}{+[a|25]+}[a| a year.]')
})

test('a row reads as either version has it, for words to quote', () => {
  assert.deepEqual([rowText(duesRow, 'before'), rowText(duesRow, 'after')], [dues.before, dues.after])
  const [gone] = diffText('Old rule.', '')
  assert.deepEqual([rowText(gone), rowText(gone, 'before'), rowText(gone, 'after')], ['Old rule.', 'Old rule.', ''])
})

test('the gap before a replacement is in the mark that runs across it, and in no other', () => {
  const classes = (marks) => render(h(TextDiff, { ...dues, ...words, marks, markLabel: null })).match(/<del class="([^"]*)"/)[1]
  const on = (from, to, id = 'a') => ({ id, first: 0, last: 0, from, to })
  assert.equal(classes([on(9, 18)]), 'deleted replaced markRunsOn')
  assert.equal(classes([{ id: 'a', first: 0, last: 0 }]), 'deleted replaced markRunsOn')
  // One that ends there, one that begins there, and both.
  assert.equal(classes([on(9, 16)]), 'deleted replaced')
  assert.equal(classes([on(16, 18)]), 'deleted replaced')
  assert.equal(classes([on(9, 16), on(16, 18, 'b')]), 'deleted replaced')
})

test('side by side, each version has the marks on its own words, with both their ends', () => {
  const split = { kind: 'split', beforeLabel: null, afterLabel: null, ...dues, ...words, markLabel: null }
  const sides = (marks) => render(h(TextDiff, { ...split, marks })).match(/<p [^>]*>.*?<\/p>/g)
  const mark = (from, to) => [{ id: 'a', first: 0, last: 0, from, to }]
  assert.deepEqual(sides(mark(9, 18)).map(redline), ['The dues [a|are $]{-[a|20]-} a year.', 'The dues [a|are $]{+[a|25]+} a year.'])
  // On words that are out, the later version has nothing to mark.
  assert.deepEqual(sides(mark(14, 16)).map(redline), ['The dues are ${-[a|20]-} a year.', 'The dues are ${+25+} a year.'])
  // From words the later version lacks: there it begins with the next it has.
  const [before, after] = sides(mark(14, 20))
  assert.match(before, /<mark[^>]* class="base starts">20/)
  assert.match(after, /<mark[^>]* class="base starts">25/)
  // Nobody can select in it yet, so its paragraphs don't say which they are.
  assert.doesNotMatch(render(h(TextDiff, { ...split, source: 'dues' })), /data-fgd-(text|paragraph)=/)
})

test('a mark of one version is on that version’s words alone, with one pair of ends and named once', () => {
  const draw = (marks, more) => render(h(TextDiff, { ...dues, ...words, marks, markLabel: 'Commented:', ...more }))
  const of = (side, from, to) => [{ id: 'a', first: 0, last: 0, from, to, side }]
  // Over the change: "are $25 a" as it is now, "are $20 a" as it was.
  const [now, was] = ['after', 'before'].map((side) => draw(of(side, 9, 20)))
  assert.equal(redline(now), 'The dues [a|are $]{-20-}{+[a|25]+}[a| a] year.')
  assert.equal(redline(was), 'The dues [a|are $]{-[a|20]-}{+25+}[a| a] year.')
  // One that begins or ends in the other version's words has its bars at its own.
  const ends = (html) => [...html.matchAll(/<mark[^>]*class="base([^"]*)">(?:<span.*?<\/span>)?(.*?)<\/mark>/g)].map(([, classes, text]) => [text, classes.trim()])
  assert.deepEqual(ends(now), [['are $', 'starts'], ['25', ''], [' a', 'ends']])
  assert.deepEqual(ends(draw(of('after', 14, 18))), [['25', 'starts ends']])
  assert.deepEqual(ends(draw(of('before', 14, 18))), [['20', 'starts ends']])
  for (const html of [now, was, draw(of('after', 14, 18))]) assert.equal(html.match(/Commented:/g).length, 1)
  // Where it has no words, it is not there.
  assert.doesNotMatch(draw(of('after', 14, 16)), /<mark/)
  // The gap before the replacement is in none of them.
  assert.match(now, /<del class="deleted replaced">/)

  // Side by side, it is in its own column.
  const columns = (side) => draw(of(side, 9, 20), { kind: 'split', beforeLabel: null, afterLabel: null }).match(/<p [^>]*>.*?<\/p>/g).map(redline)
  assert.deepEqual(columns('after'), ['The dues are ${-20-} a year.', 'The dues [a|are $]{+[a|25]+}[a| a] year.'])
  assert.deepEqual(columns('before'), ['The dues [a|are $]{-[a|20]-}[a| a] year.', 'The dues are ${+25+} a year.'])
})

test('a mark of several paragraphs can be of the one version in one, and of the other in the next', () => {
  const rows = [
    { type: 'changed', segments: [{ type: 'equal', text: 'Dues are ' }, { type: 'deleted', text: 'low' }, { type: 'inserted', text: 'high' }, { type: 'equal', text: '.' }] },
    { type: 'changed', segments: [{ type: 'deleted', text: 'One key each' }, { type: 'inserted', text: 'Keys are shared' }] },
  ]
  const marks = [{ id: 'a', first: 0, last: 1, side: ['before', 'after'] }]
  const paragraphs = render(h(TextDiff, { rows, ...words, marks, markLabel: null })).match(/<p [^>]*>.*?<\/p>/g)
  assert.deepEqual(paragraphs.map(redline), ['[a|Dues are ]{-[a|low]-}{+high+}[a|.]', '{-One key each-}{+[a|Keys are shared]+}'])
  assert.match(paragraphs[0], /class="base starts">Dues/)
  assert.match(paragraphs[1], /class="base ends">Keys/)
})

test('a mark of one version begins, and is named, in the first paragraph it has words in, and ends in the last', () => {
  const [changed] = diffText('The dues are $20.', 'The dues are $25.')
  const rows = [{ type: 'deleted', text: 'Gone one.' }, changed, { type: 'equal', text: 'Kept.' }, { type: 'deleted', text: 'Gone two.' }]
  const draw = (mark, more) => render(h(TextDiff, { rows, ...words, marks: [{ id: 'a', first: 0, last: 3, ...mark }], markLabel: 'Commented:', ...more }))
  const pieces = (html) => [...html.matchAll(/<mark[^>]*class="base([^"]*)">(?:<span.*?<\/span>)?(.*?)<\/mark>/g)].map(([, classes, text]) => [text, classes.trim()])
  const now = draw({ side: 'after' })
  assert.deepEqual(pieces(now), [['The dues are $', 'starts'], ['25', ''], ['.', ''], ['Kept.', 'ends']])
  assert.equal(now.match(/Commented:/g).length, 1)
  // A list is by the mark's own paragraphs, wherever it is drawn from.
  assert.deepEqual(pieces(draw({ side: ['after', 'before', 'after', 'after'] })), [['The dues are $', 'starts'], ['20', ''], ['.', ''], ['Kept.', 'ends']])
  const columns = draw({ side: 'after' }, { kind: 'split', beforeLabel: null, afterLabel: null })
  assert.deepEqual(pieces(columns), [['The dues are $', 'starts'], ['25', ''], ['.', ''], ['Kept.', 'ends']])
  // Of the version all of it is in, it is as it was given.
  assert.deepEqual(pieces(draw({ side: 'before' })).map(([, classes]) => classes), ['starts', '', '', '', '', 'ends'])
})

test('a side that is none of the two is no side: a database gives what it has', () => {
  const draw = (side) => redline(render(h(TextDiff, { ...dues, ...words, marks: [{ id: 'a', first: 0, last: 0, from: 9, to: 20, side }], markLabel: null })))
  const both = 'The dues [a|are $]{-[a|20]-}{+[a|25]+}[a| a] year.'
  for (const side of [null, undefined, [], [null], '', 'in', 0, {}]) assert.equal(draw(side), both, JSON.stringify(side))
  assert.notEqual(draw(['after']), both)
  const columns = render(h(TextDiff, { ...dues, ...words, kind: 'split', beforeLabel: null, afterLabel: null, marks: [{ id: 'a', first: 0, last: 0, side: 'in' }], markLabel: null }))
  assert.equal(columns.match(/class="base starts/g).length, 2)
})

test('a comparison made already is drawn as it is, by its own numbers', () => {
  const rows = diffText('One.\n\nTwo.\n\nThree.', 'One.\n\nThree.\n\nFour.')
  const compared = render(h(TextDiff, { before: 'One.\n\nTwo.\n\nThree.', after: 'One.\n\nThree.\n\nFour.', ...words }))
  assert.equal(render(h(TextDiff, { rows, ...words })), compared)
  // A part of it: its first row is 0, whatever it was in the whole.
  const part = render(h(TextDiff, { rows: rows.slice(1), source: 'rules', rowIdPrefix: 'rules', ...words }))
  assert.match(part, /^<div data-fgd-text="rules"|<div[^>]* data-fgd-text="rules"/)
  assert.match(part, /<p id="rules-1" class="paragraph" data-fgd-paragraph="0"><del/)
  assert.match(part, /<p id="rules-2" class="paragraph" data-fgd-paragraph="1">Three\./)
})

test('what stands beside a paragraph is there by its number, in a fold too, and every paragraph has the room', () => {
  const rows = diffText('A.\n\nB.\n\nC.\n\nD.', 'A.\n\nB.\n\nC.\n\nD, as amended.')
  const html = render(h(TextDiff, { rows, asides: ['1', null, '3'], rowIdPrefix: 'l', context: 1, unchangedLabel: 'Show', ...words }))
  const places = html.match(/<div id="l-\d" class="place">.*?<div class="aside">.*?<\/div><\/div>/g)
  assert.deepEqual(
    places.map((place) => place.replace(/<div id="(l-\d)".*<div class="aside">(.*)<\/div><\/div>/, '$1:$2')),
    ['l-1:1', 'l-2:', 'l-3:3', 'l-4:']
  )
})

test('what was said of a paragraph is in its place, beside the asides or alone', () => {
  const rows = diffText('A.\n\nB.', 'A.\n\nB, as amended.')
  const notes = [null, h(MarginNotes, { label: 'Comments on B' }, h(MarginNote, { about: 'b' }, 'Why?'))]
  const drawn = (props) => render(h(TextDiff, { rows, rowIdPrefix: 'l', notes, ...words, ...props }))
  for (const html of [drawn(), drawn({ asides: ['1', '2'] })]) {
    assert.match(html, /<div id="l-2" class="place">.*<div role="group" aria-label="Comments on B" data-fgd-margin-notes="".*<div tabindex="-1" data-fgd-note="b".*Why\?<\/div><\/div><\/div>/)
    assert.equal(html.match(/data-fgd-margin-notes/g).length, 1)
  }
  // It takes no room from the words, which an aside does.
  assert.doesNotMatch(drawn(), /withAsides|class="aside"/)
})

test('a paragraph somebody marked stays in view, and what is around it', () => {
  const before = Array.from({ length: 9 }, (_, i) => `Section ${i + 1}.`).join('\n\n')
  const props = { before, after: before.replace('Section 9.', 'Section 9, as amended.'), context: 1, unchangedLabel: (count) => `Show ${count}`, ...words }
  assert.match(render(h(TextDiff, props)), /Show 7/)
  const marked = render(h(TextDiff, { ...props, marks: [{ id: 'a', first: 3, last: 3 }], markLabel: null }))
  assert.match(marked, /Show 2.*Section 3\..*Section 5\..*Show 2.*Section 8\./)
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
