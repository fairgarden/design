import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { Mark, MarkedText, splitMarks } from '../src/content/mark/index.ts'

const text = 'Members must pay dues by May.'
const at = (words) => ({ from: text.indexOf(words), to: text.indexOf(words) + words.length })
/** A mark on some words of the first paragraph. */
const on = (id, words, more = {}) => ({ id, first: 0, last: 0, ...at(words), ...more })
/** The pieces as a line of text: `[ids|words]`, a `<` where a range begins and a `>` where one ends. */
const show = (pieces) =>
  pieces.map(({ text: words, marks, starts, ends }) => (marks.length === 0 ? words : `[${marks.join(' ')}|${starts ? '<' : ''}${words}${ends ? '>' : ''}]`)).join('')

test('a text is cut where a mark begins and ends, and loses no character', () => {
  assert.equal(show(splitMarks(text, [on('a', 'pay dues')])), 'Members must [a|<pay dues>] by May.')
  assert.equal(show(splitMarks(text, [])), text)
  // Without a from or a to, all of it.
  assert.equal(show(splitMarks(text, [{ id: 'a', first: 0, last: 0 }])), `[a|<${text}>]`)
  assert.deepEqual(splitMarks('', [{ id: 'a', first: 0, last: 0 }]), [])
})

test('marks that overlap are cut, never nested, and each piece has every mark over it', () => {
  assert.equal(show(splitMarks(text, [on('a', 'must pay'), on('b', 'pay dues')])), 'Members [a|<must ][a b|<pay>][b| dues>] by May.')
  // One within another, and two on the same words.
  assert.equal(show(splitMarks(text, [on('a', 'must pay dues'), on('b', 'pay')])), 'Members [a|<must ][a b|<pay>][a| dues>] by May.')
  assert.equal(show(splitMarks(text, [on('a', 'pay'), on('b', 'pay')])), 'Members must [a b|<pay>] dues by May.')
})

test('a mark over several paragraphs has its ends in the first and the last only', () => {
  const long = [{ id: 'a', first: 1, last: 3, from: 4, to: 3 }]
  const shown = ['Zero.', 'One, begun.', 'Two.', 'Three, ended.', 'Four.'].map((words, paragraph) => show(splitMarks(words, long, { paragraph })))
  assert.deepEqual(shown, ['Zero.', 'One,[a|< begun.]', '[a|Two.]', '[a|Thr>]ee, ended.', 'Four.'])
})

test('a paragraph drawn in parts is marked as one', () => {
  // "Members **must pay** dues by May.", its bold part apart.
  const parts = [text.slice(0, 8), text.slice(8, 16), text.slice(16)]
  const marks = [on('a', 'pay dues'), { id: 'all', first: 0, last: 0 }]
  let offset = 0
  const shown = parts.map((part) => {
    const pieces = show(splitMarks(part, marks, { offset, length: text.length }))
    offset += part.length
    return pieces
  })
  assert.deepEqual(shown, ['[all|<Members ]', '[all|must ][a all|<pay]', '[a all| dues>][all| by May.>]'])
})

test('a range that is not in the text marks nothing', () => {
  for (const wrong of [{ from: 9, to: 9 }, { from: 12, to: 8 }, { from: 200, to: 210 }, { first: 3, last: 3 }]) {
    assert.equal(show(splitMarks(text, [{ id: 'a', first: 0, last: 0, ...wrong }])), text, JSON.stringify(wrong))
  }
  // One that runs past the end stops there.
  assert.equal(show(splitMarks(text, [{ id: 'a', first: 0, last: 0, from: 25, to: 400 }])), 'Members must pay dues by [a|<May.>]')
})

test('marked words are native marks in the first HTML, named once and tied to what was said of them', () => {
  const marks = [on('a', 'must pay', { details: 'comment-a' }), on('b', 'pay dues', { details: 'comment-b' })]
  const html = render(h(MarkedText, { text, marks, markLabel: 'Commented:' }))
  assert.equal(html.match(/<mark /g).length, 3)
  assert.equal(html.match(/Commented:/g).length, 2)
  assert.match(html, /<mark data-fgd-marks="a" aria-details="comment-a" class="base starts">/)
  assert.match(html, /<mark data-fgd-marks="a b" aria-details="comment-b" class="base starts ends">/)
  assert.match(html, /<mark data-fgd-marks="b" class="base ends"> dues<\/mark> by May\./)
  // The words are the text still, once what is only read out is left aside.
  assert.equal(html.replace(/<span[^>]*data-fgd-aside[^>]*>.*?<\/span>/g, '').replace(/<[^>]+>/g, ''), text)
  assert.doesNotMatch(render(h(MarkedText, { text, marks, markLabel: null })), /<span/)
})

test('a Mark by itself has both its ends, unless it is a piece of one', () => {
  assert.equal(render(h(Mark, null, 'dues')), '<mark class="base starts ends">dues</mark>')
  assert.equal(render(h(Mark, { ends: false, current: true }, 'dues')), '<mark class="base current starts">dues</mark>')
})
