import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { ActivityFeed, ActivityItem } from '../src/content/activity/index.ts'
import { Comment, CommentThread } from '../src/content/comments/index.ts'
import { IndexRow, IndexRowDek, IndexRows, IndexRowsList } from '../src/content/index-rows/index.ts'
import { Icon } from '../src/foundations/icon/index.ts'
import { directionalIcons } from '../src/icons/directional.ts'
import { iconNames } from '../src/icons/paths.ts'

/** The words of a piece of markup, as a reader gets them. */
const words = (html) => html.replace(/<[^>]+>/g, '')

test('an activity with nobody to name is its sentence alone', () => {
  const html = render(h(ActivityFeed, null, h(ActivityItem, null, 'Comments closed')))
  assert.match(html, /<p[^>]*>Comments closed<\/p>/)
  assert.doesNotMatch(html, /_actor|class="actor/)
  // The spine keeps its place for the entry: the column that holds an avatar, empty, draws a dot.
  assert.match(html, /<li[^>]*><span[^>]*><\/span>/)
})

test('an activity names who did it once: the avatar beside the name is hidden', () => {
  const html = render(h(ActivityFeed, null, h(ActivityItem, { actor: 'Sam Lee', avatar: 'SL' }, 'revised Article IV')))
  assert.equal(words(html), 'SLSam Lee revised Article IV')
  assert.match(html, /aria-hidden="true">SL</)
})

test('a comment names its author once', () => {
  const html = render(h(CommentThread, null, h(Comment, { author: 'Maya Ortiz', avatar: 'MO' }, 'Agreed.')))
  assert.match(html, /aria-hidden="true">MO</)
})

test('a dek is a paragraph, and a block when it is asked to be', () => {
  const row = (dek) => render(h(IndexRows, { kind: 'article' }, h(IndexRowsList, null, h(IndexRow, null, dek))))
  assert.match(row(h(IndexRowDek, null, 'Words')), /<p[^>]*>Words<\/p>/)
  assert.match(
    row(h(IndexRowDek, { render: h('div') }, h('details', null, h('summary', null, 'More')))),
    /<div class="[^"]*"><details><summary>More<\/summary><\/details><\/div>/
  )
})

test('the inventory has a glyph for what an app does to a record', () => {
  for (const name of ['print', 'delete', 'send', 'undo', 'history', 'visibility', 'difference', 'smart_toy']) {
    assert.ok(iconNames.includes(name), name)
    assert.match(render(h(Icon, { name })), /<path[^>]* d="M/)
  }
  // A plane and a curved arrow point along the line, so they turn with it.
  assert.ok(directionalIcons.has('send') && directionalIcons.has('undo'))
  assert.ok(!directionalIcons.has('history'))
})
