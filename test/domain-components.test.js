import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { calendarFile } from '../src/data/event-calendar/index.ts'
import { AddressField } from '../src/forms/address-field/index.ts'
import { parseAmount } from '../src/forms/currency-field/index.ts'
import { addMonths, dateFormat, monthGrid, toDate, today, weekStart } from '../src/forms/date-field/dates.ts'
import { parseDate } from '../src/forms/date-field/parseDate.ts'
import { Calendar, DateField, DateRangeField } from '../src/forms/date-field/index.ts'
import { accepts, formatFileSize } from '../src/forms/file-upload/index.ts'
import { Tree, TreeItem } from '../src/navigation/tree/index.ts'
import { formatNumber, parseNumber } from '../src/utils/numerals.ts'
import { ClientProvider } from '../src/utils/ClientProvider.tsx'

test('plain dates: months keep their day inside the month, weeks start where the region starts them', () => {
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28')
  assert.equal(addMonths('2027-03-15', -3), '2026-12-15')
  assert.equal(weekStart('en-US'), 0)
  assert.equal(weekStart('de'), 1)
  assert.equal(weekStart('ar-EG'), 6)
  // March 2027 starts on a Monday: no lead day with a Monday week, six with a Sunday one.
  assert.equal(monthGrid('2027-03', 1)[0][0], '2027-03-01')
  assert.equal(monthGrid('2027-03', 0)[0][1], '2027-03-01')
})

test('a typed date reads in the order of its locale, in figures or in words', () => {
  const same = {
    'en-US': ['3/14/2027', '3/14/27', '3-14-2027', '03142027', '031427', '20270314', '2027-03-14', 'mar 14 2027', '14 March 2027', 'Sunday, March 14th, 2027', '14/3/2027'],
    'en-GB': ['14/3/2027', '14 Mar 2027'],
    'fr-FR': ['14/3/2027', '14 mars 2027'],
    'de-DE': ['14.3.2027', '14. März 27'],
    ja: ['2027/3/14', '2027年3月14日'],
    'ar-EG': ['١٤/٣/٢٠٢٧', '14/3/2027'],
  }
  for (const [locale, all] of Object.entries(same)) for (const text of all) assert.equal(parseDate(text, locale), '2027-03-14', `${locale}: ${text}`)
  assert.equal(parseDate('4/3/2027', 'en-US'), '2027-04-03')
  assert.equal(parseDate('4/3/2027', 'en-GB'), '2027-03-04')
  assert.equal(parseDate('3/14/61', 'en-US'), '1961-03-14')
})

test('what a field writes, it reads, in every calendar', () => {
  for (const locale of ['en-US', 'de', 'fr', 'es', 'pt-BR', 'pl', 'ru', 'he', 'ar-SA', 'fa', 'hi', 'bn', 'th', 'ko', 'ja', 'zh-CN', 'vi']) {
    for (const date of ['1961-11-02', '2026-12-31', '2027-03-14', '2028-02-29']) {
      for (const options of [{ dateStyle: 'medium' }, { dateStyle: 'long' }, { year: 'numeric', month: 'numeric', day: 'numeric' }]) {
        const written = dateFormat(locale, options).format(toDate(date))
        assert.equal(parseDate(written, locale), date, `${locale}: ${written}`)
      }
    }
  }
})

test('what is no date is refused, and never guessed at', () => {
  assert.equal(parseDate('  ', 'en-US'), null)
  for (const text of ['hello', '14', 'March 2027', '2/30/2027', '3/14/202', 'Decebmer 14, 2027', 'ju 3 2027', '1/2/3/4']) assert.equal(parseDate(text, 'en-US'), undefined, text)
  assert.equal(parseDate('3/14/2027', 'en-US', (date) => date > '2028-01-01'), undefined)
})

test('a date without its year is one the field accepts, this year’s first', () => {
  const now = today()
  assert.equal(parseDate('Mar 14', 'en-US'), `${now.slice(0, 4)}-03-14`)
  const [month, day] = ['01', '01']
  // January 1 is past, or today: with nothing before today accepted, it is the next one.
  const next = parseDate(`${month}/${day}`, 'en-US', (date) => date > now)
  assert.equal(next, `${Number(now.slice(0, 4)) + 1}-01-01`)
})

test('the calendar names its month and days in the locale, and marks the picked day', () => {
  const html = render(
    h(ClientProvider, { locale: 'fr-FR' }, h(Calendar, { value: '2027-03-14', onSelect: () => {}, previousLabel: 'Mois précédent', nextLabel: 'Mois suivant' }))
  )
  assert.match(html, /mars 2027/)
  assert.match(html, /aria-label="dimanche 14 mars 2027"[^>]*>14</)
  assert.match(html, /aria-pressed="true"[^>]*aria-label="dimanche 14 mars 2027"|aria-label="dimanche 14 mars 2027"[^>]*aria-pressed="true"/)
})

test('amounts are read in the locale’s marks', () => {
  assert.equal(parseAmount('1,234.50', 'en-US', 'USD'), 1234.5)
  assert.equal(parseAmount('1.234,50', 'de-DE', 'EUR'), 1234.5)
  assert.equal(parseAmount('$20', 'en-US', 'USD'), 20)
  assert.equal(parseAmount('', 'en-US', 'USD'), null)
  assert.ok(Number.isNaN(parseAmount('twenty', 'en-US', 'USD')))
})

test('amounts read the locale’s own digits, and a group mark must group as the locale does', () => {
  // What the field shows after leaving it reads back, in any digits.
  assert.equal(parseAmount('١٬٢٣٤٫٥٠', 'ar-EG', 'EGP'), 1234.5)
  assert.equal(parseAmount('۱٬۲۳۴', 'fa', 'IRR'), 1234)
  assert.equal(parseNumber('۱۲۳٫۵', 'fa'), 123.5)
  // A rial has no smaller coin.
  assert.ok(Number.isNaN(parseAmount('۱۲۳٫۵', 'fa', 'IRR')))
  assert.equal(parseAmount('১,২৩৪.৫০', 'bn', 'BDT'), 1234.5)
  assert.equal(parseAmount('1 234,50', 'fr-FR', 'EUR'), 1234.5)
  assert.equal(parseAmount('12,34,567', 'en-IN', 'INR'), 1234567)
  // A mark in the wrong place is a mistake, never a hundredfold amount.
  assert.ok(Number.isNaN(parseAmount('12.50', 'de-DE', 'EUR')))
  assert.ok(Number.isNaN(parseAmount('12,50', 'en-US', 'USD')))
  assert.ok(Number.isNaN(parseAmount('1,234,567', 'en-IN', 'INR')))
  // Thousands where the locale leaves four digits ungrouped (two-digit minimum grouping).
  assert.equal(parseNumber('1.500', 'es-ES'), 1500)
  assert.equal(parseNumber('1.500', 'es'), 1500)
  assert.equal(parseNumber('1 500', 'pl'), 1500)
  assert.equal(parseNumber('1500', 'es-ES'), 1500)
  // An English keyboard's marks where the locale's are neither "." nor ",".
  assert.equal(parseNumber('12.5', 'ar-EG'), 12.5)
  assert.equal(parseNumber('12.5', 'fa'), 12.5)
  assert.equal(parseNumber('1,234.5', 'ar-EG'), 1234.5)
  assert.ok(Number.isNaN(parseNumber('12,5', 'ar-EG')))
  assert.ok(Number.isNaN(parseNumber('12.50', 'de-DE')))
  // A number to edit is written in the locale's marks, and reads back.
  assert.equal(formatNumber(12.5, 'de-DE'), '12,5')
  assert.equal(parseNumber(formatNumber(1234.75, 'ar-EG'), 'ar-EG'), 1234.75)
})

test('a calendar keeps unavailable days in the keys’ path and its tab stop inside min and max', () => {
  const html = render(
    h(ClientProvider, { locale: 'en-US' }, h(Calendar, { defaultMonth: '2027-03', min: '2027-03-15', onSelect: () => {}, previousLabel: 'Previous', nextLabel: 'Next', isDateDisabled: (date) => date === '2027-03-20' }))
  )
  // Before min: announced as unavailable, still focusable; never a disabled button.
  assert.match(html, /aria-disabled="true"[^>]*aria-label="Sunday, March 14, 2027"|aria-label="Sunday, March 14, 2027"[^>]*aria-disabled="true"/)
  assert.doesNotMatch(html, /<button[^>]*\sdisabled=""/)
  // The tab stop is the first day that can be reached, not the 1st.
  assert.match(html, /tabindex="0"[^>]*aria-label="Monday, March 15, 2027"|aria-label="Monday, March 15, 2027"[^>]*tabindex="0"/)
})

test('a drop takes what the picker would', () => {
  const pdf = new File(['x'], 'Receipt.PDF', { type: 'application/pdf' })
  const png = new File(['x'], 'photo.png', { type: 'image/png' })
  assert.ok(accepts(pdf, '.pdf,image/*'))
  assert.ok(accepts(png, '.pdf,image/*'))
  assert.ok(!accepts(pdf, 'image/*'))
  assert.ok(accepts(pdf, undefined))
})

test('a tree’s tab stop is a shown row: a picked item in a closed folder hands it to the folder', () => {
  const html = render(
    h(
      ClientProvider,
      { locale: 'en-US' },
      h(Tree, { label: 'Documents', selectedId: 'article', defaultExpanded: [] }, h(TreeItem, { id: 'bylaws', label: 'Bylaws' }, h(TreeItem, { id: 'article', label: 'Article IV' })))
    )
  )
  assert.match(html, /data-id="bylaws"[^>]*tabindex="0"|tabindex="0"[^>]*data-id="bylaws"/)
  assert.doesNotMatch(html, /data-id="article"/)
})

test('file sizes and calendar files', () => {
  assert.equal(formatFileSize(512, 'en-US'), '512 byte')
  assert.equal(formatFileSize(3_400_000, 'en-US'), '3.4 MB')
  assert.equal(formatFileSize(3_400_000, 'ht'), formatFileSize(3_400_000, 'fr-HT'))
  assert.match(formatFileSize(3_400_000, 'ar'), /^3\.4/)
  const ics = calendarFile({ title: 'Board meeting; spring', start: '2027-03-14T19:00:00-04:00', end: '2027-03-14T21:00:00-04:00' })
  assert.match(ics, /DTSTART:20270314T230000Z/)
  assert.match(ics, /SUMMARY:Board meeting\\; spring/)
  assert.ok(ics.includes('\r\n'))
})

test('an address takes its country’s order', () => {
  const labels = { country: 'Country', line1: 'Address', line2: 'Apartment', city: 'City', region: 'Region', postal: (country) => (country === 'US' ? 'ZIP code' : 'Postal code') }
  const fields = (country) =>
    [...render(h(AddressField, { legend: 'Address', countries: [country], labels, defaultValue: { country, line1: '', city: '', postal: '' } })).matchAll(/autoComplete="([^"]+)"|autocomplete="([^"]+)"/g)].map((match) => match[1] ?? match[2])
  assert.deepEqual(fields('US'), ['address-line1', 'address-line2', 'address-level2', 'address-level1', 'postal-code'])
  assert.deepEqual(fields('DE'), ['address-line1', 'address-line2', 'postal-code', 'address-level2'])
  assert.deepEqual(fields('JP'), ['postal-code', 'address-level1', 'address-level2', 'address-line1', 'address-line2'])
  assert.match(render(h(AddressField, { legend: 'Address', countries: ['US'], labels, defaultValue: { country: 'US', line1: '', city: '', postal: '' } })), /ZIP code/)
})

test('a calendar file escapes backslashes and folds long lines at 75 octets', () => {
  const description = `Bring gloves; tools at C:\\shed, coffee — and seedlings for every plot. ${'Ünïcödé '.repeat(12)}`
  const file = calendarFile({ title: 'Work day', start: '2027-04-10T09:00:00-04:00', end: '2027-04-10T12:00:00-04:00', description })
  const encoder = new TextEncoder()
  for (const line of file.split('\r\n')) assert.ok(encoder.encode(line).length <= 75, line)
  const unfolded = file.replace(/\r\n /g, '')
  // Each backslash doubled, each semicolon and comma escaped (RFC 5545 §3.3.11).
  assert.ok(unfolded.includes(String.raw`DESCRIPTION:Bring gloves\; tools at C:\\shed\, coffee — and seedlings`))
  assert.ok(unfolded.includes('Ünïcödé Ünïcödé'))
})

test('what is wrong with a date is said under it, and marked on what takes focus', () => {
  const words = { label: 'Start', previousLabel: 'Previous month', nextLabel: 'Next month', calendarLabel: 'Choose a date' }
  const said = { ...words, description: 'A Saturday.', error: 'Choose the first day.' }
  const date = render(h(DateField, said))
  assert.match(date, /<input[^>]*aria-invalid="true"/)
  assert.match(date, /A Saturday\..*Choose the first day\./s)
  assert.doesNotMatch(render(h(DateField, words)), /aria-invalid="true"|data-invalid/)

  // A range has no input for the Field to describe: its button names both itself, in the server's HTML too.
  const range = render(h(DateRangeField, said))
  const [, described] = range.match(/<button[^>]*aria-describedby="([^"]+)"/)
  const read = described.split(' ').map((id) => range.match(new RegExp(`id="${id}"[^>]*>(.*?)</(?:p|div)>`, 's'))[1].replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ''))
  assert.deepEqual(read, ['A Saturday.', 'Choose the first day.'])
  assert.doesNotMatch(render(h(DateRangeField, words)), /aria-describedby|data-invalid/)
})

test('what a server found wrong with a part of an address is marked and said there alone', () => {
  const labels = { country: 'Country', line1: 'Street', line2: 'Apartment', city: 'City', region: 'State', postal: 'ZIP Code' }
  const html = render(h(AddressField, { legend: 'Address', countries: ['US'], labels, errors: { postal: 'That ZIP code is in another state.' } }))
  assert.equal(html.match(/<input[^>]*aria-invalid="true"/g).length, 1)
  assert.match(html, /<input[^>]*autoComplete="postal-code"[^>]*>|<input[^>]*autocomplete="postal-code"[^>]*>/)
  assert.match(html, /That ZIP code is in another state\./)
})
