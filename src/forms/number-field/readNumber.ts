import { localeTag } from '../../utils/direction'
import { isScripts, parseNumber, postedNumber, readPosted } from '../../utils/numerals'

/** The percent signs people type. */
const PERCENT = /[%\u066a\uff05\ufe6a]/g
/** The numbers that have a word of their own for a unit in some language: "2 litry", "5 litrów". */
const COUNTS = [0, 1, 2, 3, 5, 11, 0.1, 0.21, 0.22, 0.5, 1.5, 12345.6]

type Format = Intl.NumberFormatOptions

/** Whether a field with this format holds hundredths: "45%" is 0.45 there. In one with percent for its unit it is 45. */
export const isHundredths = (format?: Format) => format?.style === 'percent'

/** The number in what a format writes: without its symbol or unit, and in the locale's own marks for a number, which some have otherwise for money. */
function bare(text: string, locale: string, format: Format): string {
  const formatter = new Intl.NumberFormat(locale, format)
  const parts = COUNTS.flatMap((count) => formatter.formatToParts(count))
  // The longest first: "liters" before "liter".
  const words = parts.filter(({ type }) => type === 'currency' || type === 'unit').map(({ value }) => value).sort((one, other) => other.length - one.length)
  let number = words.reduce((left, word) => left.replaceAll(word, ''), text)
  if (isHundredths(format) || format.unit === 'percent') number = number.replace(PERCENT, '')
  if (format.currencySign === 'accounting') number = number.replace(/^[\s\u200e\u200f\u061c]*\((.*)\)\s*$/, '-$1')
  const own = new Intl.NumberFormat(locale).formatToParts(12345.6)
  const mark = (type: 'group' | 'decimal', of: Intl.NumberFormatPart[]) => of.findLast((part) => part.type === type)?.value
  const marks = new Map((['group', 'decimal'] as const).map((type) => [mark(type, parts), mark(type, own)]))
  return [...number].map((char) => marks.get(char) ?? char).join('')
}

/**
 * Reads what a NumberField posted, wherever you read the form: a plain number
 * ("1234.5"), or what somebody typed, in the page's locale ("1,234.5"), where
 * the form was sent without the page's script. Give it the field's `format`,
 * if it has one: the box then holds its symbol or unit too, and with
 * `style: 'percent'` both "45%" and "45" are 0.45. Null when it is empty or
 * isn't there, NaN when it is no number or could be two. Limits are yours to
 * check.
 */
export function readNumber(posted: FormDataEntryValue | null | undefined, locale: string, format?: Format): number | null {
  if (posted == null) return null
  if (typeof posted !== 'string') return Number.NaN
  const tag = localeTag(locale)
  const text = format === undefined ? posted : bare(posted, tag, format)
  // A unit alone, as Arabic has for one liter and for two.
  if (text.trim() === '' && posted.trim() !== '') return Number.NaN
  if (!isHundredths(format) || isScripts(posted)) return readPosted(posted, tag, text)
  const hundredths = parseNumber(text, tag)
  return hundredths === null ? null : Number((hundredths / 100).toPrecision(15))
}

/** What the script posts for `value`: a plain number, with an exponent where `readNumber` would take it for something else. */
export function plainNumber(value: number | null | undefined, locale: string, format?: Format): string {
  if (value == null) return ''
  return isHundredths(format) ? value.toExponential() : postedNumber(String(value), locale)
}

/** The options that say how to round what is shown. */
const ROUNDS = ['maximumFractionDigits', 'minimumFractionDigits', 'maximumSignificantDigits', 'minimumSignificantDigits', 'notation', 'roundingIncrement', 'roundingMode', 'roundingPriority'] as const

/**
 * The format with room for every decimal a number can hold, unless it says
 * itself how to round. Base UI rounds the number by it, and not only what it
 * shows, so it isn't cut to what `value` has now: somebody may be typing one
 * with more. Some 15 figures in all, which leaves out what arithmetic leaves
 * behind: 0.1 + 0.2 is 0.3.
 */
export function wholeFormat(value: number | null | undefined, format?: Format): Format | undefined {
  if (ROUNDS.some((option) => (format as Partial<Record<string, unknown>> | undefined)?.[option] !== undefined)) return format
  const shown = Math.abs(Number.isFinite(value) ? Number(value) : 0) * (isHundredths(format) ? 100 : 1)
  return { ...format, maximumFractionDigits: Math.max(6, 15 - Math.trunc(shown).toFixed(0).length) }
}
