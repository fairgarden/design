import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { ActivityFeed, ActivityItem } from '../src/content/activity/index.ts'
import { Comment, CommentComposer, CommentThread } from '../src/content/comments/index.ts'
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

test('a comment without an avatar has no column for one', () => {
  const html = render(h(CommentThread, null, h(Comment, { author: 'Maya Ortiz' }, 'Agreed.')))
  assert.doesNotMatch(html, /avatar|withAvatar/)
  assert.match(render(h(Comment, { author: 'Maya Ortiz', avatar: 'MO' }, 'Agreed.')), /class="comment withAvatar"/)
})

test('a comment nobody has answered has no list of replies', () => {
  const list = (replies) => render(h(Comment, { author: 'Maya Ortiz', replies }, 'Agreed.')).match(/<ul class="replies">/g)?.length ?? 0
  assert.deepEqual([list(undefined), list(null), list([]), list([h(Comment, { key: 1, author: 'Sam Lee' }, 'Same here.')])], [0, 0, 0, 1])
})

test('a composer with an action is a form a browser can post by itself', () => {
  const html = render(h(CommentComposer, { label: 'Add a comment', submitLabel: 'Post', action: '/comments', children: h('input', { type: 'hidden', name: 'on', value: '7' }) }))
  assert.match(html, /<form[^>]* action="\/comments" method="post"/)
  assert.match(html, /<textarea[^>]* name="body"/)
  assert.match(html, /<textarea[^>]* required=""/)
  assert.match(html, /name="on"/)
  // Nothing would turn it on without JavaScript, so it is never off.
  assert.doesNotMatch(html, /<button[^>]* (disabled|aria-disabled="true")/)
  // With a handler alone the empty box turns it off.
  assert.match(render(h(CommentComposer, { label: 'Add a comment', submitLabel: 'Post', onSubmit() {} })), /<button[^>]*aria-disabled="true"/)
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
  for (const name of ['print', 'delete', 'send', 'undo', 'history', 'visibility', 'difference', 'smart_toy', 'comment', 'add_comment', 'settings']) {
    assert.ok(iconNames.includes(name), name)
    assert.match(render(h(Icon, { name })), /<path[^>]* d="M/)
  }
  // A plane and a curved arrow point along the line, so they turn with it.
  assert.ok(directionalIcons.has('send') && directionalIcons.has('undo'))
  assert.ok(!directionalIcons.has('history'))
})
