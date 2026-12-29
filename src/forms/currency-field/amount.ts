import { localeTag } from '../../utils/direction'
import { decimalsOf, parseNumber, readPosted } from '../../utils/numerals'

/*
 * Amounts as a locale writes them, read and posted (§10.25). No component is
 * in here, so a server can call it: a form that is sent before the page has
 * its script, or without one, has the amount as it was typed.
 */

/** The locale's marks for a currency: its symbol and side, its decimal and group marks, its decimals. */
export function currencyParts(locale: string, currency: string) {
  const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
  const parts = format.formatToParts(12345.6)
  const symbolAt = parts.findIndex((part) => part.type === 'currency')
  const integerAt = parts.findIndex((part) => part.type === 'integer')
  // The marks are the locale's number marks: a currency with no decimals (IRR, JPY) shows no decimal mark to read.
  const marks = new Intl.NumberFormat(locale).formatToParts(12345.6)
  return {
    symbol: parts[symbolAt]?.value ?? currency,
    before: symbolAt < integerAt,
    decimal: marks.find((part) => part.type === 'decimal')?.value ?? '.',
    group: marks.find((part) => part.type === 'group')?.value ?? ',',
    digits: format.resolvedOptions().maximumFractionDigits ?? 2,
  }
}

/**
 * Reads an amount typed in the locale's marks and digits; null when empty,
 * NaN when it isn't one. The currency's symbol may be typed or not; the rest
 * reads as `parseNumber` reads it, so "12.50" in de-DE, where the dot groups,
 * is a mistake, not 1,250. So are more decimals than the currency has.
 */
export function parseAmount(text: string, locale: string, currency: string): number | null {
  const tag = localeTag(locale)
  const { symbol, digits } = currencyParts(tag, currency)
  return inCoins(parseNumber(text.replaceAll(symbol, ''), tag), digits)
}

/** An amount the currency has coins for. More decimals than that are a mistake, not to be rounded: "1.234" yen are more likely over a thousand. */
const inCoins = (amount: number | null, digits: number) => (amount === null || decimalsOf(amount) <= digits ? amount : Number.NaN)

/**
 * Reads what a CurrencyField or an AmountPicker posted, wherever you read the
 * form: a plain decimal ("1234.50"), or what somebody typed, in the page's
 * locale ("1,234.50", "$1,234.50"), where the form was sent without the page's
 * script. Null when it is empty or isn't there. NaN when it is no amount, when
 * it could be two ("1.234" in Austria), and when it has more decimals than the
 * currency. Limits are yours to check.
 */
export function readAmount(posted: FormDataEntryValue | null | undefined, locale: string, currency: string): number | null {
  if (posted == null) return null
  if (typeof posted !== 'string') return Number.NaN
  const tag = localeTag(locale)
  const { symbol, digits } = currencyParts(tag, currency)
  return inCoins(readPosted(posted, tag, posted.replaceAll(symbol, '')), digits)
}
