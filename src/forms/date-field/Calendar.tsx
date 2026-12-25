'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Button } from '../../actions/button'
import { useLocale } from '../../utils/ClientProvider'
import { formatInteger } from '../../utils/numerals'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import {
  addDays,
  addMonths,
  dateFormat,
  monthGrid,
  monthOf,
  toDate,
  today as todayOf,
  weekdays,
  weekStart as weekStartOf,
  type PlainDate,
  type PlainMonth,
} from './dates'
import styles from './date-field.module.css'

/*
 * Calendar (§10.23) [D221]: one month as a grid of days, for the date
 * fields' panels and anywhere a date is picked in place. The arrows move a
 * day (mirrored right to left) or a week, Page Up and Down a month, Home and
 * End the week's ends; Enter or Space picks. Names, weekdays and digits come
 * from the locale; the week starts where the locale's region starts it.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: date-field.module.css; CVA function `calendar`.
 * - Axes: `primary`, `secondary` → scales module classes.
 * - Defaults: none; color axes: none.
 * - States (on each day's button): `aria-pressed` → --role-select fill,
 *   --role-select-mark ink, --role-select-edge edge [§1.11.4]; inside a
 *   range → the --primary3 band between hairlines; today → a
 *   --border-size-2 underline; `:hover` (not disabled) → --role-soft-hover
 *   [D181]; `:active` → the picked look a step lighter [D271];
 *   `:focus-visible` → the ring inset; disabled → --role-muted, no
 *   hover. Never a fill alone: the selected day also takes its edge [D12].
 * - Parts: calendar, calendarHead, calendarTitle, grid, weekday, day.
 */
export const calendar = cva(styles.calendar, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type CalendarVariants = VariantProps<typeof calendar>

const subscribeNever = () => () => {}
const serverToday = (): PlainDate | null => null

/** Props for Calendar: the picked day or range, the month in view, limits, and the words. */
export type CalendarProps = {
  /** The picked day. */
  value?: PlainDate | null
  /** A picked range, drawn as a band from start to end. */
  range?: { start: PlainDate | null; end: PlainDate | null }
  /** Called with the day picked. */
  onSelect: (date: PlainDate) => void
  /** The month in view, `YYYY-MM`, controlled. */
  month?: PlainMonth
  /**
   * The month first in view. Default: the value's, else the current one, or
   * the nearest that has a day between `min` and `max`,
   * which only the browser knows: a calendar rendered on the server with
   * neither shows a placeholder month until it hydrates. A field's panel
   * opens in the browser, so it never shows; an inline calendar on a page
   * names its month here.
   */
  defaultMonth?: PlainMonth
  /** Called when the month in view changes. */
  onMonthChange?: (month: PlainMonth) => void
  /** The first day that can be picked. */
  min?: PlainDate
  /** The last day that can be picked. */
  max?: PlainDate
  /** Days that can't be picked, besides those outside `min`–`max`. */
  isDateDisabled?: (date: PlainDate) => boolean
  /** The previous month button's name: "Previous month". */
  previousLabel: React.ReactNode
  /** The next month button's name: "Next month". */
  nextLabel: React.ReactNode
  /** The day the week starts on, 0 Sunday to 6 Saturday. Default: the locale region's. */
  weekStart?: number
  /** Focus the picked day (or today) when the calendar mounts, as in a field's panel. */
  autoFocus?: boolean
  /** Primary Radix scale: the days and the rules. Never defaulted. */
  primary?: CalendarVariants['primary']
  /** Secondary Radix scale: the picked day's fill. Never defaulted. */
  secondary?: CalendarVariants['secondary']
  className?: string
}

/** One month of days to pick from. */
export function Calendar(props: CalendarProps) {
  const {
    value,
    range,
    onSelect,
    month: monthProp,
    defaultMonth,
    onMonthChange,
    min,
    max,
    isDateDisabled,
    previousLabel,
    nextLabel,
    weekStart: weekStartProp,
    autoFocus = false,
    primary,
    secondary,
    className,
  } = props
  const { locale, direction } = useLocale()
  const scope = useScopeAttributes()
  const titleId = React.useId()
  // Today is the reader's: the server and hydration mark none; a calendar
  // mounted in the browser (a field's panel) knows it from its first frame.
  const today = React.useSyncExternalStore(subscribeNever, todayOf, serverToday)

  const anchor = value ?? range?.start ?? null
  /** A day held inside min and max: focus never leaves the days that can be reached. */
  const clamp = (date: PlainDate) => (min != null && date < min ? min : max != null && date > max ? max : date)
  const [ownMonth, setOwnMonth] = React.useState<PlainMonth | null>(defaultMonth ?? (anchor ? monthOf(anchor) : null))
  // With nothing picked, the month nearest to today that has a day to pick.
  const month = monthProp ?? ownMonth ?? (today ? monthOf(clamp(today)) : null) ?? monthOf(anchor ?? '2000-01-01')
  const setMonth = (next: PlainMonth) => {
    if (monthProp === undefined) setOwnMonth(next)
    onMonthChange?.(next)
  }

  const [focus, setFocus] = React.useState<PlainDate | null>(null)
  // The grid's tab stop: the focused day, else the picked one, today or the 1st, held inside min and max when that keeps it in this month.
  const candidate = focus ?? (anchor && monthOf(anchor) === month ? anchor : today && monthOf(today) === month ? today : `${month}-01`)
  const focusTarget = monthOf(clamp(candidate)) === month ? clamp(candidate) : candidate
  const days = React.useRef(new Map<PlainDate, HTMLButtonElement>())
  const moved = React.useRef(autoFocus)
  React.useEffect(() => {
    if (!moved.current) return
    moved.current = false
    days.current.get(focusTarget)?.focus()
  })

  const disabled = (date: PlainDate) =>
    (min != null && date < min) || (max != null && date > max) || (isDateDisabled?.(date) ?? false)

  const start = weekStartProp ?? weekStartOf(locale)
  const names = weekdays(locale, start)
  const grid = monthGrid(month, start)
  const title = dateFormat(locale, { month: 'long', year: 'numeric' }).format(toDate(`${month}-01`))
  const full = dateFormat(locale, { dateStyle: 'full' })

  const moveTo = (date: PlainDate) => {
    setFocus(date)
    moved.current = true
    if (monthOf(date) !== month) setMonth(monthOf(date))
  }

  const onKeyDown = (event: React.KeyboardEvent, date: PlainDate) => {
    const forward = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const backward = direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    const weekday = (toDate(date).getUTCDay() - start + 7) % 7
    const steps: Record<string, () => PlainDate> = {
      [forward]: () => addDays(date, 1),
      [backward]: () => addDays(date, -1),
      ArrowDown: () => addDays(date, 7),
      ArrowUp: () => addDays(date, -7),
      Home: () => addDays(date, -weekday),
      End: () => addDays(date, 6 - weekday),
      PageDown: () => addMonths(date, event.shiftKey ? 12 : 1),
      PageUp: () => addMonths(date, event.shiftKey ? -12 : -1),
    }
    const step = steps[event.key]
    if (!step) return
    event.preventDefault()
    // Unavailable days stay in the path (announced as such); min and max bound it.
    moveTo(clamp(step()))
  }

  const inRange = (date: PlainDate) =>
    range?.start != null && range.end != null && date > range.start && date < range.end
  const isPicked = (date: PlainDate) => date === value || date === range?.start || date === range?.end

  return (
    <div {...scope} className={calendar({ primary, secondary, className })}>
      <div className={styles.calendarHead}>
        <Button iconOnly variant="outline" size="sm" icon="chevron_left" onClick={() => setMonth(monthOf(addMonths(`${month}-01`, -1)))}>
          {previousLabel}
        </Button>
        <p id={titleId} className={styles.calendarTitle} aria-live="polite">
          {title}
        </p>
        <Button iconOnly variant="outline" size="sm" icon="chevron_right" onClick={() => setMonth(monthOf(addMonths(`${month}-01`, 1)))}>
          {nextLabel}
        </Button>
      </div>
      <table className={styles.grid} role="grid" aria-labelledby={titleId}>
        <thead>
          <tr>
            {names.map((name) => (
              <th key={name.long} scope="col" className={styles.weekday}>
                <abbr title={name.long}>{name.short}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.map((week, row) => (
            <tr key={row}>
              {week.map((date, column) =>
                date == null ? (
                  <td key={column} />
                ) : (
                  <td key={date} role="gridcell" aria-selected={isPicked(date) || undefined}>
                    <button
                      type="button"
                      ref={(node) => {
                        if (node) days.current.set(date, node)
                        else days.current.delete(date)
                      }}
                      className={styles.day}
                      tabIndex={date === focusTarget ? 0 : -1}
                      // Focusable and announced, never picked: a disabled button would drop out of the arrow keys' path and the tab stop [APG grid].
                      aria-disabled={disabled(date) || undefined}
                      aria-pressed={isPicked(date)}
                      aria-current={date === today ? 'date' : undefined}
                      data-in-range={inRange(date) ? '' : undefined}
                      aria-label={full.format(toDate(date))}
                      onClick={() => {
                        setFocus(date)
                        if (!disabled(date)) onSelect(date)
                      }}
                      onKeyDown={(event) => onKeyDown(event, date)}
                    >
                      {formatInteger(Number(date.slice(8)), locale)}
                    </button>
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
