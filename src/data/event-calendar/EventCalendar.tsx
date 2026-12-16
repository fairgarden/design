'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Button } from '../../actions/button'
import {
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
} from '../../forms/date-field/dates'
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '../../overlays/menu'
import { Popover, PopoverPopup, PopoverTrigger } from '../../overlays/popover'
import { useLocale } from '../../utils/ClientProvider'
import { formatInteger } from '../../utils/numerals'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { say, type Words } from '../../utils/words'
import { calendarFile, calendarLinks, utc, type CalendarEntry } from './calendar'
import styles from './event-calendar.module.css'

/*
 * Event Calendar (§8.20) [D231]: a month of events and meetings. From
 * 768 px of it, a month grid, each day listing its events as links; below,
 * the days that have events as a list (an agenda), since a grid of seven
 * columns is unreadable on a phone. Weekdays, the week's start, names and
 * digits come from the locale, as in the date fields (§10.23). Add to
 * Calendar offers an event to the reader's own calendar.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: event-calendar.module.css; CVA function `eventCalendar`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: today → the day number underlined at --border-size-2; event
 *   links own theirs (Link's list hover).
 * - Parts: base, head, title, grid, weekday, day, dayNumber, events, event,
 *   eventTime, more, agenda, agendaDay, agendaDate, empty.
 * - Container: `base`; the grid from 768 px of it, the agenda below.
 */
export const eventCalendar = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof eventCalendar>

/** One event on the calendar. */
export interface CalendarEvent {
  id: string
  /** Its name. */
  title: React.ReactNode
  /** Its day, `YYYY-MM-DD`. */
  date: PlainDate
  /** When in the day, as the app words it: "7 pm". */
  time?: React.ReactNode
  /** Where it leads. */
  href?: string
}

/**
 * The month in view: controlled, or the first one. The app names it, since
 * only it knows "this month" on the server (in the organization's time
 * zone); a calendar that found it in the browser would render one month,
 * then jump to another after hydration.
 */
type EventCalendarMonthProps =
  | {
      /** The month in view, `YYYY-MM`, controlled. */
      month: PlainMonth
      defaultMonth?: undefined
    }
  | {
      month?: undefined
      /** The month first in view, `YYYY-MM`: this month, as the app's server knows it. */
      defaultMonth: PlainMonth
    }

/** Props for EventCalendar: the events, the month in view, and the words. */
export type EventCalendarProps = EventCalendarMonthProps & {
  /** The events; each shows on its day. */
  events: readonly CalendarEvent[]
  /** Called when the month in view changes. */
  onMonthChange?: (month: PlainMonth) => void
  /** The previous month button's name. */
  previousLabel: React.ReactNode
  /** The next month button's name. */
  nextLabel: React.ReactNode
  /** A grid day's overflow past three events: "2 more", from a function given the count. */
  moreLabel: Words<[count: number]>
  /** The agenda with no events this month: "No events in March". */
  emptyText: React.ReactNode
  /** The title's heading level. Default 2. */
  headingLevel?: 2 | 3
  /** An event's content, inside its link: default its time, then its title. */
  renderEvent?: (event: CalendarEvent) => React.ReactNode
  /** Builds each event's link, e.g. `(href) => <NextLink href={href} />`. Default: `<a href>`. */
  renderLink?: (href: string) => React.ReactElement<{ className?: string; children?: React.ReactNode }>
  /** The day the week starts on. Default: the locale region's. */
  weekStart?: number
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: Variants['secondary']
  className?: string
}

const subscribeNever = () => () => {}
const serverToday = (): PlainDate | null => null
const GRID_LIMIT = 3

/** A month of events (§8.20). */
export function EventCalendar(props: EventCalendarProps) {
  const {
    events,
    month: monthProp,
    defaultMonth,
    onMonthChange,
    previousLabel,
    nextLabel,
    moreLabel,
    emptyText,
    headingLevel = 2,
    renderEvent,
    renderLink,
    weekStart,
    primary,
    secondary,
    className,
  } = props
  const { locale } = useLocale()
  const scope = useScopeAttributes()
  const today = React.useSyncExternalStore(subscribeNever, todayOf, serverToday)
  const [own, setOwn] = React.useState<PlainMonth>(defaultMonth ?? monthProp ?? '')
  const month = monthProp ?? own
  const setMonth = (next: PlainMonth) => {
    if (monthProp === undefined) setOwn(next)
    onMonthChange?.(next)
  }
  const Heading = `h${headingLevel}` as 'h2' | 'h3'

  const byDay = new Map<PlainDate, CalendarEvent[]>()
  for (const event of events) {
    if (monthOf(event.date) !== month) continue
    byDay.set(event.date, [...(byDay.get(event.date) ?? []), event])
  }
  const start = weekStart ?? weekStartOf(locale)
  const names = weekdays(locale, start)
  const title = dateFormat(locale, { month: 'long', year: 'numeric' }).format(toDate(`${month}-01`))
  const dayName = dateFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  const link = (event: CalendarEvent) => {
    const words = renderEvent?.(event) ?? (
      <>
        {event.time != null ? (
          <>
            <span className={styles.eventTime}>{event.time}</span>{' '}
          </>
        ) : null}
        <span>{event.title}</span>
      </>
    )
    if (event.href == null) return <span className={styles.event}>{words}</span>
    return React.cloneElement(renderLink?.(event.href) ?? <a href={event.href} />, { className: styles.event, children: words })
  }

  return (
    <section {...scope} className={eventCalendar({ primary, secondary, className })} aria-label={title}>
      <div className={styles.head}>
        <Button iconOnly variant="outline" size="sm" icon="chevron_left" onClick={() => setMonth(monthOf(addMonths(`${month}-01`, -1)))}>
          {previousLabel}
        </Button>
        <Heading className={styles.title} aria-live="polite">
          {title}
        </Heading>
        <Button iconOnly variant="outline" size="sm" icon="chevron_right" onClick={() => setMonth(monthOf(addMonths(`${month}-01`, 1)))}>
          {nextLabel}
        </Button>
      </div>
      <table className={styles.grid}>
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
          {monthGrid(month, start).map((week, row) => (
            <tr key={row}>
              {week.map((date, column) => {
                if (date == null) return <td key={column} className={styles.day} />
                const list = byDay.get(date) ?? []
                return (
                  <td key={date} className={styles.day} aria-current={date === today ? 'date' : undefined}>
                    <span className={styles.dayNumber}>{formatInteger(Number(date.slice(8)), locale)}</span>
                    {list.length > 0 ? (
                      <ul className={styles.events}>
                        {list.slice(0, GRID_LIMIT).map((event) => (
                          <li key={event.id}>{link(event)}</li>
                        ))}
                        {list.length > GRID_LIMIT ? (
                          // The rest of the day: a Popover of all its events, named by the day, so none is out of reach.
                          <li className={styles.more}>
                            <Popover>
                              <PopoverTrigger variant="text" size="sm">
                                {say(moreLabel, list.length - GRID_LIMIT)}
                              </PopoverTrigger>
                              <PopoverPopup aria-label={dayName.format(toDate(date))} className={styles.dayPopup}>
                                <p className={styles.agendaDate}>{dayName.format(toDate(date))}</p>
                                <ul className={styles.events}>
                                  {list.map((event) => (
                                    <li key={event.id}>{link(event)}</li>
                                  ))}
                                </ul>
                              </PopoverPopup>
                            </Popover>
                          </li>
                        ) : null}
                      </ul>
                    ) : null}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className={styles.agenda}>
        {byDay.size === 0 ? (
          <p className={styles.empty}>{emptyText}</p>
        ) : (
          [...byDay.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([date, list]) => (
              <div key={date} className={styles.agendaDay}>
                <p className={styles.agendaDate} aria-current={date === today ? 'date' : undefined}>
                  {dayName.format(toDate(date))}
                </p>
                <ul className={styles.events}>
                  {list.map((event) => (
                    <li key={event.id}>{link(event)}</li>
                  ))}
                </ul>
              </div>
            ))
        )}
      </div>
    </section>
  )
}

export { calendarFile, calendarLinks, eventTime, type CalendarEntry } from './calendar'

/** Props for AddToCalendar: the event and the words of the button and its choices. */
export type AddToCalendarProps = {
  event: CalendarEntry
  /** The button's words: "Add to Calendar". */
  label: React.ReactNode
  /** The Google Calendar choice's words. */
  googleLabel: React.ReactNode
  /** The Outlook choice's words. */
  outlookLabel: React.ReactNode
  /** The calendar file's words: "Download (.ics)". */
  fileLabel: React.ReactNode
  /** The downloaded file's name. Default: the event's title, as a file name, with `.ics`. */
  fileName?: string
  /** The button's variant. Default `outline`. */
  variant?: 'solid' | 'outline' | 'text'
}

/** Offers an event to the reader's calendar: Google, Outlook, or a file (§8.20). */
export function AddToCalendar(props: AddToCalendarProps) {
  const { event, label, googleLabel, outlookLabel, fileLabel, fileName, variant = 'outline' } = props
  // The file takes the event's own name: no word of the component's.
  const download =
    fileName ??
    `${
      event.title
        .trim()
        .replace(/[\\/:*?"<>|]+/g, '')
        .replace(/\s+/g, '-') || utc(event.start)
    }.ics`
  const { google, outlook } = calendarLinks(event)
  const file = `data:text/calendar;charset=utf-8,${encodeURIComponent(calendarFile(event))}`
  return (
    <Menu>
      <MenuTrigger variant={variant} size="sm" icon="event">
        {label}
      </MenuTrigger>
      <MenuPopup>
        <MenuItem render={<a href={google} target="_blank" rel="noreferrer" />}>{googleLabel}</MenuItem>
        <MenuItem render={<a href={outlook} target="_blank" rel="noreferrer" />}>{outlookLabel}</MenuItem>
        <MenuItem render={<a href={file} download={download} />}>{fileLabel}</MenuItem>
      </MenuPopup>
    </Menu>
  )
}
