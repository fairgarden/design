/*
 * Plain dates for the date fields (§10.23) [D221]: ISO strings
 * (`2027-03-14`), with no time and no time zone, so a date is the same day
 * on the server and in every reader's browser. Names come from Intl in the
 * page's locale, formatted in UTC so the zone never moves a day.
 */

/** A plain date, `YYYY-MM-DD`. */
export type PlainDate = string
/** A month, `YYYY-MM`. */
export type PlainMonth = string

const pad = (value: number, length = 2) => String(value).padStart(length, '0')

export function toDate(date: PlainDate): Date {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

export function fromDate(date: Date): PlainDate {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

export function isPlainDate(value: unknown): value is PlainDate {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && fromDate(toDate(value)) === value
}

export function addDays(date: PlainDate, days: number): PlainDate {
  const next = toDate(date)
  next.setUTCDate(next.getUTCDate() + days)
  return fromDate(next)
}

/** The same day in another month, kept inside that month's length. */
export function addMonths(date: PlainDate, months: number): PlainDate {
  const [year, month, day] = date.split('-').map(Number)
  const first = new Date(Date.UTC(year, month - 1 + months, 1))
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  first.setUTCDate(Math.min(day, length))
  return fromDate(first)
}

export const monthOf = (date: PlainDate): PlainMonth => date.slice(0, 7)

/** Today in the reader's own calendar. Read only after mount: the server's today may differ. */
export function today(): PlainDate {
  const now = new Date()
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Regions whose week starts on Sunday (0) or Saturday (6); the rest start on Monday (1). Fixed, so server and browser agree. */
const SUNDAY = new Set(['US', 'CA', 'MX', 'BR', 'JP', 'KR', 'TW', 'HK', 'MO', 'IL', 'PH', 'ZA', 'SA', 'IN', 'PK', 'BD', 'TH', 'ID', 'KE', 'GT', 'HN', 'NI', 'PA', 'PE', 'PY', 'SV', 'DO', 'PR', 'VE', 'CO', 'ET', 'NP', 'YE', 'ZW', 'BZ', 'JM', 'TT', 'BS'])
const SATURDAY = new Set(['AE', 'AF', 'BH', 'DJ', 'DZ', 'EG', 'IQ', 'IR', 'JO', 'KW', 'LY', 'OM', 'QA', 'SD', 'SY'])

/** The day a week starts on in `locale`: 0 Sunday, 1 Monday, 6 Saturday. */
export function weekStart(locale: string): number {
  let region: string | undefined
  try {
    region = new Intl.Locale(locale).maximize().region
  } catch {
    region = undefined
  }
  if (region && SUNDAY.has(region)) return 0
  if (region && SATURDAY.has(region)) return 6
  return 1
}

/** The month's weeks, each seven days long; days outside the month are null. */
export function monthGrid(month: PlainMonth, start: number): (PlainDate | null)[][] {
  const [year, number] = month.split('-').map(Number)
  const first = new Date(Date.UTC(year, number - 1, 1))
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate()
  const lead = (first.getUTCDay() - start + 7) % 7
  const cells: (PlainDate | null)[] = Array.from({ length: lead }, () => null)
  for (let day = 1; day <= length; day += 1) cells.push(`${month}-${pad(day)}`)
  while (cells.length % 7 !== 0) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7))
}

const formats = new Map<string, Intl.DateTimeFormat>()
export function dateFormat(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}${JSON.stringify(options)}`
  let format = formats.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' })
    formats.set(key, format)
  }
  return format
}

/** The weekday names from `start`, short and long, in `locale`. */
export function weekdays(locale: string, start: number): { short: string; long: string }[] {
  // 2023-01-01 was a Sunday.
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(Date.UTC(2023, 0, 1 + ((start + index) % 7)))
    return {
      short: dateFormat(locale, { weekday: 'short' }).format(day),
      long: dateFormat(locale, { weekday: 'long' }).format(day),
    }
  })
}
