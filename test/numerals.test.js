import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { Pagination } from '../src/navigation/pagination/index.ts'
import { ClientProvider } from '../src/utils/ClientProvider.tsx'
import { langTag, localeTag } from '../src/utils/direction.ts'
import { asciiDigits, formatInteger, parseNumber } from '../src/utils/numerals.ts'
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

test('Arabic says its digits where it names no country with its own', () => {
  for (const [locale, tag, twelve] of [
    ['ar', 'ar-u-nu-latn', '12'],
    ['ar-001', 'ar-001-u-nu-latn', '12'],
    ['ar_US', 'ar-US-u-nu-latn', '12'],
    ['ar-u-ca-gregory', 'ar-u-ca-gregory-nu-latn', '12'],
    // A country's own, and what somebody asks for, stay.
    ['ar-MA', 'ar-MA', '12'],
    ['ar-EG', 'ar-EG', '١٢'],
    ['ar-u-nu-arab', 'ar-u-nu-arab', '١٢'],
    ['bn', 'bn', '১২'],
    ['ur', 'ur', '12'],
  ]) {
    assert.equal(localeTag(locale), tag)
    assert.equal(localeTag(tag), tag, 'said once')
    assert.equal(formatInteger(12, localeTag(locale)), twelve)
  }
  // What a `lang` says is the language alone.
  assert.equal(langTag('ar'), 'ar')
  assert.equal(langTag('ar_US'), 'ar-US')
})

test('Haitian Creole goes by Haitian French, not by whatever the server or the browser speaks', () => {
  for (const locale of ['ht', 'ht-HT', 'ht_HT']) assert.equal(localeTag(locale), 'fr-HT')
  assert.equal(localeTag('fr-HT'), 'fr-HT')
  assert.equal(langTag('ht'), 'ht')
  assert.equal(new Intl.NumberFormat(localeTag('ht')).format(1234.5), '1\u202f234,5')
})

test('the digits of every script are read as what they are', () => {
  const systems = Intl.supportedValuesOf('numberingSystem').map((system) => [system, new Intl.NumberFormat(`en-u-nu-${system}`, { useGrouping: false }).format(1234567890)])
  // All but 一二三, which are words, and the bold and other figures of Unicode, five sets in a row, among them.
  const digits = systems.filter(([, shown]) => /^\p{Nd}{10}$/u.test(shown))
  assert.ok(digits.length > 60)
  for (const [system, shown] of digits) assert.equal(asciiDigits(shown), '1234567890', system)
  for (const bold of ['𝟏𝟎𝟎', '𝟙𝟘𝟘', '𝟣𝟢𝟢', '𝟭𝟬𝟬', '𝟷𝟶𝟶']) assert.equal(parseNumber(bold, 'en-US'), 100, bold)
})
