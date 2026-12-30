import { localeTag } from '../../utils/direction'
import { asciiDigits } from '../../utils/numerals'
import { dateFormat, fromDate, toDate, today, type PlainDate } from './dates'

/*
 * Reads a date somebody types (§10.23): in figures in their locale's order,
 * with a month's name, or as ISO. What it takes is wider than what the field
 * writes, since the field then shows what it understood, in words.
 */

type Part = 'year' | 'month' | 'day'
type Parts = Record<Part, number>

const FIGURES = { year: 'numeric', month: 'numeric', day: 'numeric' } as const

/** Any script's digits as ASCII ones, and no marks that only set a direction. */
const plain = (text: string) => asciiDigits(text.normalize('NFKC').replace(/\p{Cf}/gu, ''))

/** A day's year, month and day in the locale's own calendar, the Persian or the Buddhist one as well. */
function partsOf(date: PlainDate, locale: string): Parts {
  const parts = { year: 0, month: 0, day: 0 }
  for (const { type, value } of dateFormat(locale, FIGURES).formatToParts(toDate(date))) {
    if (type === 'year' || type === 'month' || type === 'day') parts[type] = Number(plain(value).replace(/\D/g, ''))
  }
  return parts
}

/** The order the locale writes a date's figures in. */
function orderOf(locale: string): Part[] {
  const parts = dateFormat(locale, FIGURES).formatToParts(toDate('2027-03-14')).map(({ type }) => type)
  return (['year', 'month', 'day'] as Part[]).sort((one, other) => parts.indexOf(one) - parts.indexOf(other))
}

/** The day that has these parts in the locale's calendar, or null where there is none, such as February 30. */
function dayOf(wanted: Parts, locale: string): PlainDate | null {
  let date = fromDate(new Date(Date.UTC(wanted.year, wanted.month - 1, wanted.day)))
  // In the calendar the ISO date is in, that is the day. In another one it is a first guess, brought closer each time.
  for (let round = 0; round < 12; round += 1) {
    if (!/^\d{4}-/.test(date)) return null
    const got = partsOf(date, locale)
    const off = (wanted.year - got.year) * 365.25 + (wanted.month - got.month) * 30.4 + (wanted.day - got.day)
    if (off === 0) return date
    const next = toDate(date)
    next.setUTCDate(next.getUTCDate() + (Math.trunc(off) || Math.sign(off)))
    date = fromDate(next)
  }
  return null
}

/** A word by its letters: "Sept." and "มี.ค." are written with points, or without. */
const letters = (word: string, locale: string) => plain(word).toLocaleLowerCase(locale).replace(/[^\p{L}\p{M}]/gu, '')

const names = new Map<string, Map<string, number>>()
/** Every month's names in the locale, long and short, as they stand in a date and alone. */
function monthNames(locale: string): Map<string, number> {
  let found = names.get(locale)
  if (!found) {
    found = new Map()
    for (let day = 0; day < 366; day += 14) {
      const date = new Date(Date.UTC(2027, 0, 1 + day))
      const { month } = partsOf(fromDate(date), locale)
      for (const width of ['long', 'short'] as const) {
        for (const options of [{ month: width }, { month: width, day: 'numeric' }] as const) {
          const name = dateFormat(locale, options).formatToParts(date).find(({ type }) => type === 'month')?.value
          // One with a figure in it, "3月", is read as figures.
          if (name && !/\p{Nd}/u.test(name)) found.set(letters(name, locale), month)
        }
      }
    }
    names.set(locale, found)
  }
  return found
}

/**
 * The month a word names: whole, or by its first three letters or more, where
 * only one starts so; or with one letter before it, as Hebrew writes "in March".
 */
function monthOfWord(word: string, locale: string): number | null {
  const all = monthNames(locale)
  const exact = all.get(word)
  if (exact != null) return exact
  if ([...word].length < 3) return null
  const months = new Set([...all].filter(([name]) => name.startsWith(word) || (name.length > 2 && word.slice(1) === name)).map(([, month]) => month))
  return months.size === 1 ? [...months][0] : null
}

/** A year of two figures is the nearest one, no more than 20 years ahead: "61" is 1961. */
function fullYear(text: string, now: number): number | null {
  if (text.length === 4) return Number(text)
  if (text.length !== 2) return null
  const year = Math.floor(now / 100) * 100 + Number(text)
  return year > now + 20 ? year - 100 : year
}

/**
 * The day somebody typed: null for nothing, undefined for what is no date, or
 * one that `accepts` refuses. "3/14/2027", "14 mars 2027", "2027-03-14" and
 * "03142027" all read. Without a year it is this year's, or else the next or
 * the last one's, whichever is accepted.
 */
export function parseDate(text: string, locale: string, accepts: (date: PlainDate) => boolean = () => true): PlainDate | null | undefined {
  const typed = plain(text).trim().toLocaleLowerCase(locale)
  if (typed === '') return null

  const iso = typed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (iso) {
    const [year, month, day] = iso.slice(1).map(Number)
    const date = new Date(Date.UTC(year, month - 1, day))
    const read = fromDate(date)
    return date.getUTCMonth() === month - 1 && date.getUTCDate() === day && accepts(read) ? read : undefined
  }

  const now = partsOf(today(), locale)
  const order = orderOf(locale)
  const words = typed.split(/[\s\d,/\-\u2013\u060c\u3001]+/u).map((word) => letters(word, locale)).filter(Boolean)
  const named = [...new Set(words.map((word) => monthOfWord(word, locale)).filter((month) => month != null))]
  const figures: string[] = typed.match(/\d+/g) ?? []
  /** The ways the figures can be read, the likeliest first: each figure with the part it is. */
  let ways: [Part, string][][]
  const as = (parts: Part[]) => parts.map((part, index): [Part, string] => [part, figures[index] ?? ''])

  if (named.length > 1) return undefined
  if (named.length === 1) {
    const rest = order.filter((part) => part !== 'month')
    ways = [as(figures.length === 1 ? ['day'] : figures[0]?.length === 4 ? ['year', 'day'] : figures[1]?.length === 4 ? ['day', 'year'] : rest)]
  } else if (figures.length === 1 && (figures[0].length === 8 || figures[0].length === 6)) {
    // Figures alone, as a phone's number pad types them.
    const cut = (parts: Part[]) => {
      let at = 0
      return parts.map((part): [Part, string] => [part, figures[0].slice(at, (at += part === 'year' ? figures[0].length - 4 : 2))])
    }
    ways = [cut(order), cut(['year', 'month', 'day'])]
  } else {
    // Words that name no month are a month nobody could read, unless the figures say it all: "Sunday, 3/14/2027".
    if (figures.length === 2 && words.some((word) => [...word].length > 2)) return undefined
    const start: Part[] = figures[0]?.length === 4 ? ['year', 'month', 'day'] : order
    // Where the month can't be one, as in "14/3/2027" on an American page, it was the day.
    const swapped = start.map((part) => (part === 'day' ? 'month' : part === 'month' ? 'day' : part))
    ways = [start, swapped].map((parts) => as(figures.length === 2 ? parts.filter((part) => part !== 'year') : parts))
  }
  if (figures.length > 1 && figures.length !== ways[0].length) return undefined

  for (const way of ways) {
    const said: Partial<Parts> = named.length === 1 ? { month: named[0] } : {}
    for (const [part, figure] of way) said[part] = (part === 'year' ? fullYear(figure, now.year) : figure.length <= 2 ? Number(figure) : null) ?? 0
    const { month, day, year } = said
    if (!month || !day || year === 0 || month > 13 || day > 31) continue
    const days = (year == null ? [now.year, now.year + 1, now.year - 1] : [year]).map((one) => dayOf({ year: one, month, day }, locale)).filter((date) => date != null)
    if (days.length > 0) return days.find(accepts)
  }
  return undefined
}

/**
 * Reads what a DateField posted, wherever you read the form: a plain date
 * ("2027-03-14"), or what somebody typed, in the page's locale ("3/14/2027",
 * "March 14"), where the form was sent without the page's script. A date typed
 * without a year is this year's, so show somebody what you read. Null when it
 * is empty or isn't there, undefined when it is no date or one that `accepts`
 * refuses.
 */
export function readDate(posted: FormDataEntryValue | null | undefined, locale: string, accepts?: (date: PlainDate) => boolean): PlainDate | null | undefined {
  if (posted == null) return null
  return typeof posted === 'string' ? parseDate(posted, localeTag(locale), accepts) : undefined
}
