import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { EditableTable } from '../src/data/editable-table/index.ts'
import { Avatar, AvatarFallback, AvatarGroup } from '../src/feedback/avatar/index.ts'
import { Progress } from '../src/feedback/progress/index.ts'
import { Checkbox } from '../src/forms/checkbox/index.ts'
import { Input } from '../src/forms/input/index.ts'
import { Switch } from '../src/forms/switch/index.ts'
import { ClientProvider } from '../src/utils/ClientProvider.tsx'
import { highlightMatch } from '../src/utils/highlightMatch.tsx'

const inLocale = (locale, node) => render(h(ClientProvider, { locale }, node))
const marked = (parts) => render(h('span', null, parts)).match(/<mark[^>]*>([^<]*)<\/mark>/g)?.map((mark) => mark.replace(/<[^>]+>/g, ''))

test('a match is marked on the label’s own letters, its case folded in the page’s language', () => {
  // "İ" folds to two code units: the match after it stays on "stan".
  assert.deepEqual(marked(highlightMatch('İstanbul', 'stan', 'm', 'en')), ['stan'])
  // Turkish folds I to ı, so "ı" finds the capital.
  assert.deepEqual(marked(highlightMatch('IRMAK', 'ırm', 'm', 'tr')), ['IRM'])
  assert.deepEqual(marked(highlightMatch('Seed swap, seed order', 'seed', 'm', 'en')), ['Seed', 'seed'])
})

test('a steps progress counts from min, in the locale’s digits', () => {
  const html = inLocale('en-US', h(Progress, { kind: 'steps', min: 1, max: 4, value: 2, label: 'Steps' }))
  assert.match(html, /aria-valuetext="1\/3"/)
  assert.match(inLocale('ar-EG', h(Progress, { kind: 'steps', max: 4, value: 2, label: 'Steps' })), /٢\/٤/)
})

test('an avatar group’s overflow is signed in the locale’s digits', () => {
  const people = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((name) => h(Avatar, { key: name }, h(AvatarFallback, null, name)))
  assert.match(inLocale('ar-EG', h(AvatarGroup, null, ...people)), /[+؜]*٢|٢\+/)
})

test('help text describes its checkbox or switch, and is not part of its name', () => {
  for (const html of [
    inLocale('en', h(Checkbox, { description: 'One a month' }, 'Email me receipts')),
    inLocale('en', h(Switch, { description: 'One a month', stateLabels: { on: 'On', off: 'Off' } }, 'Email me receipts')),
  ]) {
    const id = html.match(/<span id="([^"]+)" aria-hidden="true"[^>]*>One a month/)?.[1]
    assert.ok(id, html)
    assert.match(html, new RegExp(`aria-describedby="${id}"`))
  }
})

test('a textarea’s count is its description, in the locale’s digits', () => {
  const html = inLocale('ar-EG', h(Input, { multiline: true, limit: 200, defaultValue: 'abc', 'aria-label': 'Note' }))
  const id = html.match(/<span id="([^"]+)"[^>]*>.*?٣\/٢٠٠/s)?.[1]
  assert.ok(id, html)
  assert.match(html, new RegExp(`aria-describedby="${id}"`))
})

test('an editable table shows numbers in the locale’s marks', () => {
  const html = inLocale(
    'de-DE',
    h(EditableTable, {
      caption: 'Members',
      rows: [{ id: '1', name: 'Maya', dues: 12.5 }],
      getRowKey: (row) => row.id,
      rowHeader: 'name',
      columns: [
        { key: 'name', header: 'Name' },
        { key: 'dues', header: 'Dues', editor: 'number', numeric: true },
      ],
      onRowChange: () => {},
      emptyText: 'None',
      editCellLabel: (column, row) => `Edit ${column}, ${row}`,
      editLabel: (row) => `Edit ${row}`,
      saveLabel: 'Save',
      cancelLabel: 'Cancel',
      closeLabel: 'Close',
    })
  )
  assert.match(html, />12,5</)
})
