import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { parseAmount, readAmount } from '../src/forms/currency-field/index.ts'
import { readDate } from '../src/forms/date-field/index.ts'
import { NumberField, readNumber } from '../src/forms/number-field/index.ts'
import { plainNumber, wholeFormat } from '../src/forms/number-field/readNumber.ts'
import { postedNumber } from '../src/utils/numerals.ts'

/*
 * What a server gets from an amount, a number, or a date: plain, from the page's script,
 * or as somebody typed it before the script was there.
 */

test('an amount reads the same as it was typed, and as the script posts it', () => {
  for (const [typed, locale, currency, amount] of [
    ['1,250.50', 'en-US', 'USD', 1250.5],
    ['$1,250.50', 'en-US', 'USD', 1250.5],
    ['45', 'en-US', 'USD', 45],
    ['1.250,50 €', 'de-DE', 'EUR', 1250.5],
    ['1.234', 'de-DE', 'EUR', 1234],
    ['1 250,50', 'fr-FR', 'EUR', 1250.5],
    ['١٬٢٥٠٫٥', 'ar-EG', 'EGP', 1250.5],
    ['1500', 'ja-JP', 'JPY', 1500],
    // A dinar has three decimals, and the dot groups in Tunis and in Berlin.
    ['1,234', 'ar-TN', 'TND', 1.234],
    ['1.234', 'ar-TN', 'TND', 1234],
    ['1,234', 'de-DE', 'KWD', 1.234],
  ]) {
    assert.equal(readAmount(typed, locale, currency), amount, `${typed} in ${locale}`)
    const digits = new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits
    const plain = postedNumber(amount.toFixed(digits), locale)
    assert.equal(Number(plain), amount, `${plain} is a plain decimal`)
    assert.equal(readAmount(plain, locale, currency), amount, `${plain} in ${locale}`)
  }
})

test('every plain amount is read back in every locale', () => {
  for (const locale of ['en-US', 'de-DE', 'es', 'pl', 'fr-FR', 'pt-BR', 'ar-EG', 'ar-TN', 'fa-IR', 'hi-IN', 'bn-BD', 'de-CH', 'ru']) {
    for (const [currency, digits] of [['USD', 2], ['JPY', 0], ['KWD', 3]]) {
      for (const amount of [0, 1, 1.5, 12, 999, 1000, 1234, 1234.5, 12345, 1234567, -12.5]) {
        const plain = postedNumber(amount.toFixed(digits), locale)
        assert.equal(readAmount(plain, locale, currency), Number(amount.toFixed(digits)), `${plain} ${currency} in ${locale}`)
      }
    }
  }
})

test('nothing is no amount, and words are none', () => {
  assert.equal(readAmount('', 'en-US', 'USD'), null)
  assert.equal(readAmount(new FormData().get('dues'), 'en-US', 'USD'), null)
  assert.ok(Number.isNaN(readAmount(new File([], 'dues.txt'), 'en-US', 'USD')))
  assert.ok(Number.isNaN(readAmount('forty', 'en-US', 'USD')))
  assert.ok(Number.isNaN(readAmount('1,25', 'en-US', 'USD')))
  // Typed so on a German page it is a mistake to the field. It is also what the script posts for 12,50, and can be nothing else.
  assert.ok(Number.isNaN(parseAmount('12.50', 'de-DE', 'EUR')))
  assert.equal(readAmount('12.50', 'de-DE', 'EUR'), 12.5)
})

test("digits of any script are read, whatever the page's own are", () => {
  for (const locale of ['ar', 'ar-u-nu-latn', 'ar-EG', 'ar-MA', 'ur', 'en-US', 'fr-FR', 'bn']) {
    for (const typed of ['١٢', '۱۲', '১২', '１２', '12']) {
      assert.equal(readNumber(typed, locale), 12, `${typed} in ${locale}`)
      assert.equal(readAmount(typed, locale, 'USD'), 12, `${typed} dollars in ${locale}`)
      assert.equal(parseAmount(typed, locale, 'USD'), 12, `${typed} dollars in ${locale}, with the script`)
    }
    // With the marks that go with them.
    assert.equal(readNumber('١٬٢٣٤٫٥', locale), 1234.5, locale)
    assert.equal(readAmount('-١٢٫٥٠', locale, 'USD'), -12.5, locale)
  }
  assert.equal(readAmount('١٬٢٣٤٫٥٠ US$', 'ar', 'USD'), 1234.5)
  assert.equal(readNumber('٤٥٪', 'ar', { style: 'percent' }), 0.45)
  // The page's marks still count: a comma on these pages groups.
  assert.ok(Number.isNaN(readAmount('١٢,٥', 'ar-u-nu-latn', 'USD')))
  assert.ok(Number.isNaN(readNumber('١٬٢٣', 'ar-u-nu-latn')))
  assert.ok(Number.isNaN(readNumber('١٢٫٥٫٥', 'ar-u-nu-latn')))
})

test('a form in Haitian Creole is read as its fields write it', () => {
  // The box is written in the provider's locale, `fr-HT`, and read in the page's.
  assert.equal(readAmount('1\u202f234,50', 'ht', 'USD'), 1234.5)
  assert.equal(parseAmount('1 234,50', 'ht', 'USD'), 1234.5)
  assert.equal(readNumber('1234,5', 'ht'), 1234.5)
  assert.equal(readNumber(postedNumber('1.234', 'fr-HT'), 'ht'), 1.234)
  assert.equal(readDate('14/3/2027', 'ht'), '2027-03-14')
  assert.equal(readDate('14 mars 2027', 'ht'), '2027-03-14')
})

test('an amount that could be two is none', () => {
  // Over a thousand to whoever types it, and one and a bit to a server that reads it plainly.
  for (const locale of ['de-AT', 'pt-PT', 'fr-FR', 'fr-CH', 'pl-PL', 'ru-RU', 'sv-SE', 'en-ZA']) {
    for (const typed of ['1.234', '25.000', '-1.234']) {
      assert.ok(Number.isNaN(parseAmount(typed, locale, 'EUR')), `${typed} in ${locale}, with the script`)
      assert.ok(Number.isNaN(readAmount(typed, locale, 'EUR')), `${typed} in ${locale}`)
    }
  }
  // More decimals than the currency has, and what only a computer writes.
  for (const [typed, locale, currency] of [['12.345', 'en-US', 'USD'], ['1.234', 'en-US', 'JPY'], ['12,345', 'de-DE', 'EUR'], ['5e3', 'en-US', 'USD'], ['1e5', 'en-US', 'USD'], ['1.2340', 'de-DE', 'EUR']]) {
    assert.ok(Number.isNaN(parseAmount(typed, locale, currency)), `${typed} ${currency} in ${locale}, with the script`)
    assert.ok(Number.isNaN(readAmount(typed, locale, currency)), `${typed} ${currency} in ${locale}`)
  }
  assert.equal(readAmount('12.3400', 'en-US', 'USD'), 12.34)
})

test('a date reads the same as it was typed, and as the script posts it', () => {
  for (const [typed, locale] of [['3/14/2027', 'en-US'], ['March 14, 2027', 'en-US'], ['14.3.2027', 'de-DE'], ['14 mars 2027', 'fr-FR'], ['2027-03-14', 'en-US'], ['2027-03-14', 'fa-IR']]) {
    assert.equal(readDate(typed, locale), '2027-03-14', `${typed} in ${locale}`)
  }
  assert.equal(readDate('', 'en-US'), null)
  assert.equal(readDate('soon', 'en-US'), undefined)
  assert.equal(readDate('2027-03-14', 'en-US', (date) => date > '2027-04-01'), undefined)
})

test('a number reads the same as it was typed, and as the script posts it', () => {
  for (const [typed, locale, format, number] of [
    ['1,250.25', 'en-US', undefined, 1250.25],
    ['3,375', 'de-DE', undefined, 3.375],
    ['3.375', 'de-DE', undefined, 3375],
    ['$1,250.00', 'en-US', { style: 'currency', currency: 'USD' }, 1250],
    ['12 liters', 'en-US', { style: 'unit', unit: 'liter', unitDisplay: 'long' }, 12],
    ['1 liter', 'en-US', { style: 'unit', unit: 'liter', unitDisplay: 'long' }, 1],
    ['45%', 'en-US', { style: 'percent' }, 0.45],
    ['45 %', 'de-DE', { style: 'percent' }, 0.45],
    // Hundredths, whether somebody types the sign or not.
    ['45', 'en-US', { style: 'percent' }, 0.45],
    ['7,25', 'de-DE', { style: 'percent' }, 0.0725],
    ['45%', 'en-US', { style: 'unit', unit: 'percent' }, 45],
    ['5 litrów', 'pl-PL', { style: 'unit', unit: 'liter', unitDisplay: 'long' }, 5],
    ['2 литра', 'ru-RU', { style: 'unit', unit: 'liter', unitDisplay: 'long' }, 2],
    // Money has a mark of its own in Austria.
    ['€ 1.234,50', 'de-AT', { style: 'currency', currency: 'EUR' }, 1234.5],
    ['-€ 1.234,50', 'de-AT', { style: 'currency', currency: 'EUR' }, -1234.5],
    ['($1,234.50)', 'en-US', { style: 'currency', currency: 'USD', currencySign: 'accounting' }, -1234.5],
  ]) {
    assert.equal(readNumber(typed, locale, format), number, `${typed} in ${locale}`)
    const plain = plainNumber(number, locale, format)
    assert.equal(Number(plain), number, `${plain} is a plain number`)
    assert.equal(readNumber(plain, locale, format), number, `${plain} in ${locale}`)
  }
  assert.equal(readNumber('', 'en-US'), null)
  assert.equal(readNumber(null, 'en-US'), null)
  assert.ok(Number.isNaN(readNumber('1.234', 'fr-FR')))
  assert.ok(Number.isNaN(readNumber('a few', 'en-US')))
})

test('a number nobody has touched is read back whole from what the field shows', () => {
  const says = (value, locale, format) => new Intl.NumberFormat(locale, wholeFormat(value, format)).format(value)
  for (const [value, locale, format, shown] of [
    [3.14159, 'en-US', undefined, '3.14159'],
    [3.14159, 'de-DE', undefined, '3,14159'],
    [0.0725, 'en-US', { style: 'percent' }, '7.25%'],
    [0.07, 'en-US', { style: 'percent' }, '7%'],
    [1.234, 'en-US', { style: 'currency', currency: 'USD' }, '$1.234'],
    [5, 'en-US', { style: 'currency', currency: 'USD' }, '$5.00'],
    [1234.5, 'en-US', undefined, '1,234.5'],
    [1234567.123456, 'en-US', undefined, '1,234,567.123456'],
    [0.0001, 'en-US', undefined, '0.0001'],
  ]) {
    assert.equal(says(value, locale, format), shown)
    assert.equal(readNumber(shown, locale, format), value)
  }
  // Arithmetic's leavings are nobody's.
  assert.equal(says(0.1 + 0.2, 'en-US'), '0.3')
  assert.equal(says(0.0725 + 0.0025 * 3, 'en-US', { style: 'percent' }), '8%')
  // A format that says how to round is the app's own.
  for (const own of [{ maximumFractionDigits: 2 }, { style: 'currency', currency: 'USD', roundingIncrement: 5 }, { roundingMode: 'floor' }]) assert.equal(wholeFormat(3.14159, own), own)
})

test('what a field shows in the digits of its page is read back', () => {
  // A script whose digits take the room of two each is written in 0 to 9: Chakma, and Fulani in Adlam.
  for (const [locale, shown] of [['bn', '১,২৩৪.৫'], ['mr', '१,२३४.५'], ['my', '၁,၂၃၄.၅'], ['ar-EG', '١٬٢٣٤٫٥'], ['fa', '۱٬۲۳۴٫۵'], ['zh-u-nu-hanidec', '一,二三四.五'], ['ccp', '1,234.5'], ['ff-Adlm', '1⹁234.5'], ['en-u-nu-beng', '১,২৩৪.৫']]) {
    for (const [value, format, text] of [[1234.5, undefined, shown], [-1234567.25], [0.0725, { style: 'percent' }], [12.5, { style: 'percent' }], [12.5, { style: 'currency', currency: 'USD' }]]) {
      const field = createElement(NumberField, { name: 'hours', locale, defaultValue: value, format, decrementLabel: 'Less', incrementLabel: 'More' })
      const box = render(field).match(/<input[^>]* name="hours"[^>]*>/)[0].match(/ value="([^"]*)"/)[1]
      if (text) assert.equal(box, text, locale)
      assert.equal(readNumber(box, locale, format), value, `${box} in ${locale}`)
    }
  }
})

test('a field whose number is none is still drawn', () => {
  for (const [value, format] of [[Number.NaN], [Number.POSITIVE_INFINITY], [Number.NaN, { style: 'percent' }], [1e300]]) {
    const field = createElement(NumberField, { name: 'hours', defaultValue: value, format, decrementLabel: 'Less', incrementLabel: 'More' })
    assert.match(render(field), /<input[^>]* name="hours"/)
  }
})
