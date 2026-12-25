import assert from 'node:assert/strict'
import { test } from 'node:test'

import remarkPunctuation, { punctuate } from '../vale/remark-punctuation.mjs'
import { kept, samples } from './punctuation.samples.js'

const text = (value) => ({ type: 'text', value })
const run = (...children) => {
  const tree = { type: 'root', children }
  remarkPunctuation()(tree)
  return tree
}

test('what is typed with plain keys is shown with its real punctuation', () => {
  for (const [typed, shown] of samples) assert.equal(punctuate(typed), shown)
})

test('what is right already stays, and so does what a hyphen, an x or a space belongs to', () => {
  for (const text of [...kept, ...samples.map(([, shown]) => shown), 'a bed 6\' 2" long', 'in --primary, version 1.2-3'])
    assert.equal(punctuate(text), text)
})

test('a quotation can hold bold words, links and code, and code keeps its marks', () => {
  const strong = { type: 'strong', children: [text('yes')] }
  const code = { type: 'element', tagName: 'code', children: [text('a="b"')] }
  const paragraph = {
    type: 'paragraph',
    children: [text('Say "'), strong, text('" to "'), { type: 'inlineCode', value: 'it\'s' }, text('", '), code, text("'s twin")],
  }
  run(paragraph)
  assert.deepEqual(
    paragraph.children.map((child) => child.value ?? child.children[0].value),
    ['Say “', 'yes', '” to “', "it's", '”, ', 'a="b"', '’s twin']
  )
})

test('a comment beside a mark is not seen, and a space made by hand is one', () => {
  const paragraph = {
    type: 'paragraph',
    children: [text('not '), { type: 'mdxTextExpression', value: '/* vale off */' }, text('"this"'), { type: 'mdxTextExpression', value: "' '" }, text('"or that"')],
  }
  run(paragraph)
  assert.deepEqual(paragraph.children.map((child) => child.value), ['not ', '/* vale off */', '“this”', "' '", '“or that”'])
})

test('a quotation in one paragraph has no effect on the next', () => {
  const first = { type: 'paragraph', children: [text('"The first of two')] }
  const second = { type: 'paragraph', children: [text('"The second"')] }
  run(first, { type: 'blockquote', children: [second] })
  assert.equal(second.children[0].value, '“The second”')
})

test('the title and description of a page turn too, and its other metadata does not', () => {
  const property = (name, value) => ({ type: 'Property', key: { type: 'Identifier', name }, value: { type: 'Literal', value, raw: JSON.stringify(value) } })
  const title = property('title', "A garden's gate")
  const other = property('category', "Can't say")
  const init = { type: 'ObjectExpression', properties: [title, other] }
  const declaration = { declarations: [{ id: { name: 'metadata' }, init }] }
  run({ type: 'mdxjsEsm', data: { estree: { body: [{ declaration }] } } })
  assert.equal(title.value.value, 'A garden’s gate')
  assert.equal(title.value.raw, '"A garden’s gate"')
  assert.equal(other.value.value, "Can't say")
})

test('nothing is replaced across two pieces of a page, and a key in <kbd> stays', () => {
  const kbd = { type: 'mdxJsxTextElement', name: 'kbd', attributes: [], children: [text('-')] }
  const strong = { type: 'strong', children: [text('-')] }
  const paragraph = { type: 'paragraph', children: [text('Press '), kbd, text(' or '), strong, text(' to zoom out')] }
  run(paragraph)
  assert.deepEqual(paragraph.children.map((child) => child.value ?? child.children[0].value), ['Press ', '-', ' or ', '-', ' to zoom out'])
})

test('a backslash in the file keeps a key as it is', () => {
  const source = 'Beds 3\\-5 and 3-5, a \\"mark\\"'
  const value = 'Beds 3-5 and 3-5, a "mark"'
  const node = { ...text(value), position: { start: { offset: 0 }, end: { offset: source.length } } }
  remarkPunctuation()({ type: 'root', children: [{ type: 'paragraph', children: [node] }] }, { toString: () => source })
  assert.equal(node.value, 'Beds 3-5 and 3–5, a "mark"')
})

test('a heading keeps the address its typed words give it', () => {
  const heading = (value) => ({ type: 'heading', depth: 2, children: [text(value)] })
  const { children } = run(heading('Grades 3-5'), heading("What's new"), heading('Grades 3-5'), {
    type: 'heading',
    depth: 2,
    children: [text('Grades '), { type: 'inlineCode', value: '3-5' }]
  })
  assert.deepEqual(children.map((node) => node.data?.hProperties.id), ['grades-3-5', undefined, 'grades-3-5-1', 'grades-3-5-2'])
})

test('the words of a picture and of a component turn too, and its other attributes do not', () => {
  const picture = { type: 'image', url: "it's.png", alt: "It's open 3-5", title: "The garden's gate" }
  const attribute = (name, value) => ({ type: 'mdxJsxAttribute', name, value })
  const card = { type: 'mdxJsxFlowElement', name: 'Card', attributes: [attribute('title', "It's here"), attribute('id', 'a--b')], children: [] }
  run({ type: 'paragraph', children: [text('See '), picture] }, card)
  assert.deepEqual([picture.url, picture.alt, picture.title], ["it's.png", 'It’s open 3–5', 'The garden’s gate'])
  assert.deepEqual(card.attributes.map(({ value }) => value), ['It’s here', 'a--b'])
})

test('two figures that could be a range or a break keep their hyphen', () => {
  for (const typed of ['2 weeks - 1 month', 'Week 4 - Week 1', '4-bed - 5-bed', '500-2000 members']) assert.equal(punctuate(typed), typed)
})

test('raw HTML in Markdown is seen through, and what it marks as code stays', () => {
  const html = (value) => ({ type: 'html', value })
  const paragraph = {
    type: 'paragraph',
    children: [html('<em>'), text('"yes"'), html('</em>'), text(' or '), html('<kbd>'), text("'"), html('</kbd>'), text(" it's")]
  }
  run(paragraph)
  assert.equal(paragraph.children.map((child) => child.value).join(''), "<em>“yes”</em> or <kbd>'</kbd> it’s")
})
