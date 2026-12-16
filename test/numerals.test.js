import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { Pagination } from '../src/navigation/pagination/index.ts'
import { ClientProvider } from '../src/utils/ClientProvider.tsx'
import { formatInteger } from '../src/utils/numerals.ts'
import { MarkerIndex } from '../src/utils/Ornament.tsx'

test('whole numbers take the locale digits, padded with its zero', () => {
  assert.equal(formatInteger(7, 'en-US', 2), '07')
  assert.equal(formatInteger(7, 'bn', 2), '০৭')
  assert.equal(formatInteger(12, 'fa'), '۱۲')
  // Ungrouped: a page or an index reads as one figure.
  assert.equal(formatInteger(1234, 'en-US'), '1234')
})

test('page numbers and numbered markers follow the provider locale', () => {
  const pages = render(
    h(
      ClientProvider,
      { locale: 'bn' },
      h(Pagination, {
        page: 2,
        count: 3,
        getHref: (page) => `/news/${page}`,
        pageLabel: (page) => `Page ${page}`,
        previousLabel: 'Previous',
        nextLabel: 'Next',
      })
    )
  )
  assert.match(pages, />২</)
  assert.doesNotMatch(pages, /aria-hidden="true">2</)

  assert.match(render(h(ClientProvider, { locale: 'bn' }, h(MarkerIndex, { value: 3 }))), />০৩</)
  assert.match(render(h(MarkerIndex, { value: 3 })), />03</)
})
