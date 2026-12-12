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
