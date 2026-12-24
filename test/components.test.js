import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { Button } from '../src/actions/button/index.ts'
import { Link } from '../src/actions/link/index.ts'
import { Chart } from '../src/data/chart/index.ts'
import { Meter } from '../src/feedback/meter/index.ts'
import { Skeleton, SkeletonGroup, SkeletonText } from '../src/feedback/skeleton/index.ts'
import { Slider } from '../src/forms/slider/index.ts'
import { ClientProvider, useLocale } from '../src/utils/ClientProvider.tsx'
import { EditableTable } from '../src/data/editable-table/index.ts'
import { Avatar, AvatarFallback, AvatarGroup } from '../src/feedback/avatar/index.ts'
import { Progress } from '../src/feedback/progress/index.ts'
import { Checkbox } from '../src/forms/checkbox/index.ts'
import { Input } from '../src/forms/input/index.ts'
import { Switch } from '../src/forms/switch/index.ts'
import { highlightMatch } from '../src/utils/highlightMatch.tsx'

/** An element as a server component can hand it to the server's render: a lazy wrapper, its props out of reach. */
const lazily = (element) => ({
  $$typeof: Symbol.for('react.lazy'),
  _payload: element,
  _init: (payload) => payload,
})

for (const [name, wrap] of [['an element', (element) => element], ['a lazy wrapper', lazily]]) {
  test(`a Button given a link as ${name} is a link in the server's HTML`, () => {
    const html = render(h(Button, { nativeButton: false, render: wrap(h('a', { href: '/give' })) }, 'Give'))
    assert.match(html, /^<a [^>]*href="\/give"/)
    assert.doesNotMatch(html, /role="button"/)
  })

  test(`a Link given a link as ${name} prints its URL`, () => {
    const html = render(h(Link, { render: wrap(h('a', { href: 'https://example.org/trails' })) }, 'Trails'))
    assert.match(html, /example\.org\/trails[^"]*</)
  })
}

test('a Button that goes to a web address prints it cleaned, at any length, and any other as written', () => {
  const printed = (href) => render(h(Button, { nativeButton: false, render: h('a', { href }) }, 'Give')).match(/data-print-url="([^"]*)"/)?.[1]
  assert.equal(printed('https://www.example.org/give/to-the-river-fund/2027/?utm_source=mail'), 'example.org/give/to-the-river-fund/2027')
  assert.equal(printed('/give'), '/give')
  assert.equal(render(h(Button, null, 'Give')).includes('data-print-url'), false)
})

test("an ordinal Meter's value is the active stop's word", () => {
  const html = render(h(Meter, { kind: 'ordinal', value: 1, stops: ['Low', 'Medium', 'High'] }))
  assert.match(html, /aria-valuetext="Medium"/)
})

test("a range Slider's thumbs carry the names they are given", () => {
  const html = render(h(Slider, { defaultValue: [20, 80], thumbLabels: ['Minimum price', 'Maximum price'] }))
  assert.match(html, /aria-label="Minimum price"/)
  assert.match(html, /aria-label="Maximum price"/)
  assert.doesNotMatch(html, /start range|end range/)
})

const directions = { 'ar-EG': 'rtl', ar_EG: 'rtl', pa_Arab_PK: 'rtl', pa_Guru_IN: 'ltr', en_US: 'ltr' }
for (const [locale, direction] of Object.entries(directions)) {
  test(`${locale} is written ${direction}`, () => {
    const Direction = () => useLocale().direction
    assert.equal(render(h(ClientProvider, { locale }, h(Direction))), direction)
  })
}

// The plot itself draws only in a browser, where the docs' tests find it by this name.
test("a Chart's caption has the id its plot is named by, as a component too", () => {
  const Caption = () => 'Visitors rose in May'
  const html = render(
    h(Chart, {
      caption: h(Caption),
      data: [{ month: 'May', visitors: 4 }],
      categoryKey: 'month',
      series: [{ key: 'visitors', name: 'Visitors' }],
      categoryLabel: 'Month',
      tableLabel: 'Show Data Table',
    })
  )
  assert.match(html, /<span id="[^"]+-caption">Visitors rose in May<\/span>/)
})

const locales = { 'fr-CA': 'fr-CA', en_US: 'en-US', ar_EG: 'ar-EG', 'favicon.ico': 'en-US' }
for (const [given, tag] of Object.entries(locales)) {
  test(`ClientProvider takes the locale ${given}`, () => {
    const Locale = () => useLocale().locale
    assert.equal(render(h(ClientProvider, { locale: given }, h(Locale))), tag)
    // A component that formats numbers renders under it.
    assert.match(render(h(ClientProvider, { locale: given }, h(Meter, { value: 40 }))), /aria-valuetext/)
  })
}

test('a Skeleton says nothing, and takes the size it is given', () => {
  const html = render(h(Skeleton, { width: '12ch', shape: 'box', height: 40 }))
  assert.match(html, /^<span [^>]*aria-hidden="true"/)
  assert.match(html, /--skeleton-width:12ch/)
  assert.match(html, /--skeleton-height:40px/)
  assert.equal(render(h(SkeletonText, { lines: 4 })).match(/--skeleton-width:60%/g).length, 1)
})

test('what is in a SkeletonGroup is out of reach, and its words wait to be said', () => {
  const html = render(h(SkeletonGroup, { label: 'Loading your trips…' }, h('a', { href: '/trips' }, 'Trips')))
  // What is busy is beside its words, not around them: they may be held back in there.
  assert.match(html, /^<div class="[^"]*"><div [^>]*aria-busy="true"[^>]*inert=""[^>]*><a .*<\/a><\/div><span role="status"/)
  assert.match(html, /<span role="status"[^>]*><\/span>/)
  assert.doesNotMatch(html, /Loading your trips/)
})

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
  assert.match(inLocale('ar-EG', h(AvatarGroup, null, ...people)), /\+٢/)
})

test('help text describes its checkbox or switch, stays readable, and is not part of its name', () => {
  for (const html of [
    inLocale('en', h(Checkbox, { description: 'One a month' }, 'Email me receipts')),
    inLocale('en', h(Switch, { description: 'One a month', stateLabels: { on: 'On', off: 'Off' } }, 'Email me receipts')),
  ]) {
    const labelId = html.match(/<span id="([^"]+)"[^>]*>Email me receipts/)?.[1]
    const descriptionId = html.match(/<span id="([^"]+)"[^>]*>One a month/)?.[1]
    assert.ok(labelId && descriptionId, html)
    assert.match(html, new RegExp(`aria-labelledby="${labelId}"`))
    assert.match(html, new RegExp(`aria-describedby="${descriptionId}"`))
    // Readable in the page, not only as a description.
    assert.doesNotMatch(html, /aria-hidden="true"[^>]*>One a month/)
  }
  // Without help text the label names the control as before.
  assert.doesNotMatch(inLocale('en', h(Checkbox, null, 'Email me receipts')), /aria-labelledby/)
})

test('a textarea’s count is its description, in the locale’s digits', () => {
  const html = inLocale('ar-EG', h(Input, { multiline: true, limit: 200, defaultValue: 'abc', 'aria-label': 'Note' }))
  const id = html.match(/<span id="([^"]+)"[^>]*>.*?٣\/٢٠٠/s)?.[1]
  assert.ok(id, html)
  assert.match(html, new RegExp(`aria-describedby="${id}"`))
})

test('an editable table shows numbers as their editor writes them: the locale’s marks, ungrouped, every decimal', () => {
  const html = inLocale(
    'de-DE',
    h(EditableTable, {
      caption: 'Members',
      rows: [{ id: '1', name: 'Maya', dues: 12.5, joined: 2026, rate: 0.12345 }],
      getRowKey: (row) => row.id,
      rowHeader: 'name',
      columns: [
        { key: 'name', header: 'Name' },
        { key: 'dues', header: 'Dues', editor: 'number', numeric: true },
        // No editor: a year isn't grouped, a rate isn't rounded.
        { key: 'joined', header: 'Joined', numeric: true },
        { key: 'rate', header: 'Rate', editor: 'number', numeric: true },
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
  assert.match(html, />2026</)
  assert.match(html, />0,12345</)
})
