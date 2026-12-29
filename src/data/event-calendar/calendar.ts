/*
 * An event offered to a calendar: as an iCalendar file and as links
 * that open Google Calendar's and Outlook's new-event forms. Plain functions,
 * so the web's AddToCalendar and the email's share them. This module has no
 * 'use client', so a route handler can import it and answer with the file.
 */
import { localeTag } from '../../utils/direction'

/** An event to add to a calendar. */
export interface CalendarEntry {
  /** Its name. */
  title: string
  /** Its start, an ISO date-time with its offset: `2027-03-14T19:00:00-04:00`. */
  start: string
  /** Its end, likewise. */
  end: string
  /** The zone it takes place in, by its IANA name (`America/New_York`): `eventTime` writes the time there, and names it. */
  timeZone?: string
  location?: string
  description?: string
  /** A stable id for the calendar file. Default: from the title and start. */
  uid?: string
}

export const utc = (iso: string) =>
  new Date(iso)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
/** A TEXT value escaped as RFC 5545 §3.3.11 asks: its backslashes first, then its semicolons, commas and line breaks. */
const escape = (text: string) =>
  text
    .replace(/\\/g, '\\\\')
    .replace(/[;,]/g, (mark) => `\\${mark}`)
    .replace(/\r?\n/g, '\\n')

/**
 * A content line folded at 75 octets (RFC 5545 §3.1): each further piece on
 * a line of its own after a space, never inside a character's UTF-8 bytes.
 */
function fold(line: string): string {
  const encoder = new TextEncoder()
  const pieces: string[] = []
  let piece = ''
  let octets = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    // The first line holds 75 octets; each continuation, after its leading space, 74.
    if (octets + size > (pieces.length === 0 ? 75 : 74)) {
      pieces.push(piece)
      piece = ''
      octets = 0
    }
    piece += char
    octets += size
  }
  pieces.push(piece)
  return pieces.join('\r\n ')
}

/** The event as an iCalendar file (RFC 5545), the format every calendar app opens. */
export function calendarFile(entry: CalendarEntry): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FairGarden//Design',
    'BEGIN:VEVENT',
    `UID:${entry.uid ?? `${utc(entry.start)}-${encodeURIComponent(entry.title)}`}`,
    `DTSTAMP:${utc(entry.start)}`,
    `DTSTART:${utc(entry.start)}`,
    `DTEND:${utc(entry.end)}`,
    `SUMMARY:${escape(entry.title)}`,
    ...(entry.location ? [`LOCATION:${escape(entry.location)}`] : []),
    ...(entry.description ? [`DESCRIPTION:${escape(entry.description)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.map(fold).join('\r\n')
}

/** The links that open the event in Google Calendar's and Outlook's new-event forms. */
export function calendarLinks(event: CalendarEntry): { google: string; outlook: string } {
  const google = new URL('https://calendar.google.com/calendar/render')
  google.search = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${utc(event.start)}/${utc(event.end)}`,
    ...(event.location ? { location: event.location } : {}),
    ...(event.description ? { details: event.description } : {}),
  }).toString()
  const outlook = new URL('https://outlook.live.com/calendar/0/action/compose')
  outlook.search = new URLSearchParams({
    subject: event.title,
    startdt: new Date(event.start).toISOString(),
    enddt: new Date(event.end).toISOString(),
    ...(event.location ? { location: event.location } : {}),
    ...(event.description ? { body: event.description } : {}),
  }).toString()
  return { google: google.toString(), outlook: outlook.toString() }
}

/** The parts of a date in each style; `dateStyle` itself can't be asked for with a zone's name. */
const dateParts = {
  full: { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' },
  long: { year: 'numeric', month: 'long', day: 'numeric' },
  medium: { year: 'numeric', month: 'short', day: 'numeric' },
} as const

/**
 * When the event is, as one range in the locale (`Sunday, March 14, 2027,
 * 7:00 – 9:00 PM ET`), in its own time zone and with the zone's name: a
 * server that writes an email or a page for any reader has no reader's zone
 * to go by, and a reader elsewhere has to know whose clock it is. The name is
 * the locale's own ("New York Time" in British English).
 */
export function eventTime(
  event: Pick<CalendarEntry, 'start' | 'end'> & Required<Pick<CalendarEntry, 'timeZone'>>,
  options: { locale: string; dateStyle?: 'full' | 'long' | 'medium' },
): string {
  const format = new Intl.DateTimeFormat(localeTag(options.locale), {
    ...dateParts[options.dateStyle ?? 'full'],
    hour: 'numeric',
    minute: '2-digit',
    timeZone: event.timeZone,
    timeZoneName: 'shortGeneric',
  })
  return format.formatRange(new Date(event.start), new Date(event.end))
}
