/*
 * Numbers in the locale's own digits, written and read (P10, D32): a count,
 * a page or an index reads 12 in English, ১২ in Bengali and ١٢ in Egypt,
 * as Intl formats them, never the figures a template string writes; and a
 * number a reader types is read in the same marks, and in any script's
 * digits. Server and browser agree, both formatting with the same locale.
 */

const formatters = new Map<string, Intl.NumberFormat>()

/**
 * `value` as a whole number in `locale`, zero-padded to `minimumIntegerDigits`
 * with the locale's zero ("03", "০৩"). Ungrouped: an index or a page is read
 * as one figure.
 */
export function formatInteger(value: number, locale: string, minimumIntegerDigits = 1): string {
  const key = `${locale} ${minimumIntegerDigits}`
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      useGrouping: false,
      minimumIntegerDigits,
      maximumFractionDigits: 0,
    })
    formatters.set(key, formatter)
  }
  return formatter.format(value)
}

/** Marks that set a number's direction, which a reader's typing may carry: LRM, RLM, ALM. */
const bidiMarks = /[\u200e\u200f\u061c]/g
/** The spaces a locale groups with (fr: U+202F, ru: U+00A0), and the plain space a reader types instead. */
const spaceLike = /[\s\u00a0\u202f]/
const spaceRun = /[\s\u00a0\u202f]+/g
const GROUP = '\u0001'
const DECIMAL = '\u0002'

/** Any script's digits as ASCII ones: ١٢, ۱۲ and ১২ are 12, whatever the page writes. */
export const asciiDigits = (text: string): string =>
  text.replace(/\p{Nd}/gu, (digit) => {
    // A script's ten digits stand together, from its zero, and a few scripts right behind one another.
    const code = digit.codePointAt(0)!
    let zero = code
    while (/\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero -= 1
    return String((code - zero) % 10)
  })

/** The locale's digits, mapped to ASCII, for those that are letters elsewhere: 一二三, where the tag asks for them. */
function digitMap(locale: string): Map<string, string> {
  const shown = new Intl.NumberFormat(locale, { useGrouping: false }).format(1234567890)
  return new Map([...shown].map((char, index) => [char, String((index + 1) % 10)]))
}

/** The locale's decimal and group marks. */
function marksOf(locale: string) {
  const parts = new Intl.NumberFormat(locale).formatToParts(12345.6)
  return {
    decimal: parts.find((part) => part.type === 'decimal')?.value ?? '.',
    group: parts.find((part) => part.type === 'group')?.value ?? ',',
  }
}

/** Text with its digits in ASCII, the locale's group and decimal marks as placeholders, and no direction marks. */
function marked(text: string, locale: string): string {
  const { decimal, group } = marksOf(locale)
  const digits = digitMap(locale)
  let plain = asciiDigits([...text.replace(bidiMarks, '')].map((char) => digits.get(char) ?? char).join(''))
  // A locale that groups with a space takes any space as its group mark; elsewhere spaces are dropped.
  plain = spaceLike.test(group) ? plain.replace(spaceRun, GROUP) : plain.replace(spaceRun, '').replaceAll(group, GROUP)
  plain = plain.replaceAll(decimal, DECIMAL)
  // The marks that go with ١٢ say the same on every page, and nothing else.
  plain = plain.replaceAll('\u066c', GROUP).replaceAll('\u066b', DECIMAL)
  // Where neither mark is "." or "," (ar-EG, fa: "٫" and "٬"), a reader on an English keyboard types those:
  // unambiguous there, so "." reads as the decimal mark and "," as the group mark (still checked below).
  if (![decimal, group].some((mark) => mark === '.' || mark === ',')) plain = plain.replaceAll(',', GROUP).replaceAll('.', DECIMAL)
  return plain
}

/**
 * Reads a number typed in the locale's marks and digits ("1.234,5" in
 * de-DE, "١٬٢٣٤٫٥" in ar-EG; any script's digits read, with "٬" and "٫"
 * too, and "." and "," where the locale's own marks are neither); null when
 * empty, NaN when it isn't one. Group marks are optional, but where typed they
 * must group as the locale does ("12,34,567" in en-IN, "1.500" in es): "12.50"
 * in de-DE, where the dot groups, is a mistake, not 1,250.
 */
export function parseNumber(text: string, locale: string): number | null {
  const plain = marked(text.trim(), locale)
    .replace(/^[-\u2212]/, '-')
    .replace(new RegExp(`^${GROUP}+|(?<=^-)${GROUP}+|${GROUP}+$`, 'g'), '')
  if (plain === '') return null
  const match = plain.match(new RegExp(`^(-?)([\\d${GROUP}]*)(?:${DECIMAL}(\\d*))?$`))
  if (!match) return Number.NaN
  const [, sign, integer, fraction = ''] = match
  const whole = integer.replaceAll(GROUP, '')
  if (whole === '' && fraction === '') return Number.NaN
  if (integer.includes(GROUP)) {
    // As the locale groups it, or grouped always: es and pl write 1500 ungrouped (two-digit minimum grouping), but "1.500" is theirs too.
    const grouped = (useGrouping?: 'always') => marked(new Intl.NumberFormat(locale, { maximumFractionDigits: 0, useGrouping }).format(Number(whole)), locale)
    if (grouped() !== integer && grouped('always') !== integer) return Number.NaN
  }
  return Number(`${sign}${whole || '0'}.${fraction || '0'}`)
}

/** A number as the locale writes it to be edited: its digits and decimal mark, ungrouped, every decimal kept ("12,5" in de-DE). */
export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 20 }).format(value)
}

/** A number as the script posts it: a plain decimal, or JavaScript's exponent, which nobody types ("1.234e+0"). */
const PLAIN = /^-?\d+(\.\d+)?$/
const EXPONENT = /^-?\d(\.\d+)?e[-+]\d+$/
/** Over a thousand to somebody who groups with a dot, and one and a bit to somebody who doesn't. */
const EITHER = /^-?[1-9]\d{0,2}\.\d{3}$/

/** Whether it is a number only the script posts, whatever the field's format. */
export const isScripts = (posted: string) => EXPONENT.test(posted.trim())

/**
 * Reads a number a form posted: as somebody typed it, in the locale's marks,
 * or as the script posts it (`postedNumber`). Null when empty. NaN when it is
 * neither, and when it can't be told which: "1.234" is NaN where the locale
 * has no use for that dot. `number` is what is left of what was typed without
 * a symbol or a unit.
 */
export function readPosted(posted: string, locale: string, number = posted): number | null {
  const text = posted.trim()
  if (isScripts(text)) return Number(text)
  const typed = parseNumber(number, locale)
  return Number.isNaN(typed) && PLAIN.test(text) && !EITHER.test(text) ? Number(text) : typed
}

/** What the script posts for a plain decimal: itself, or with an exponent where it would be read as something else. */
export function postedNumber(plain: string, locale: string): string {
  return plain === '' || readPosted(plain, locale) === Number(plain) ? plain : Number(plain).toExponential()
}

/** How many decimals a number has: 2 for 12.25. */
export function decimalsOf(value: number): number {
  const [digits, exponent] = value.toExponential().split('e')
  return Math.max(0, (digits.split('.')[1]?.length ?? 0) - Number(exponent))
}
