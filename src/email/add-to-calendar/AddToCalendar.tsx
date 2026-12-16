import * as React from 'react'

import { Button } from '../button/Button'
import { Inline } from '../inline/Inline'
import { calendarLinks, type CalendarEntry } from '../../data/event-calendar/calendar'
import { emailScope } from '../../utils/email/expand'

export { eventTime, type CalendarEntry } from '../../data/event-calendar/calendar'

/** Props for the email AddToCalendar: the event, the calendar file's address, and the words of each choice. */
export interface AddToCalendarProps {
  event: CalendarEntry
  /** The Google Calendar button's words. */
  googleLabel: React.ReactNode
  /** The Outlook button's words. */
  outlookLabel: React.ReactNode
  /** Where the event's calendar file is served (`calendarFile` gives its contents), or none. Never a `data:` address: mail clients block them. */
  fileHref?: string
  /** The file button's words: "Other calendars (.ics)". */
  fileLabel?: React.ReactNode
  /** The buttons' variant. Default `outline`. */
  variant?: 'solid' | 'outline' | 'text'
}

/**
 * Add to Calendar (§8.20) in email: the web's menu of choices as a row of
 * small buttons, which stack below 480 px: Google Calendar and Outlook,
 * which open their new-event forms, and the calendar file every other app
 * opens. The file has to be served (the app's route, or attached and linked
 * by `cid:`): mail clients block a `data:` address. Put the event's date,
 * time and place above it, in a Spec List, with `eventTime` for the range.
 *
 * What differs: no menu, as an email has no popup. The row doesn't print: a
 * printed page can't add to a calendar, and the facts above it carry the
 * event.
 */
export function AddToCalendar(props: AddToCalendarProps) {
  const { event, googleLabel, outlookLabel, fileHref, fileLabel, variant = 'outline' } = props
  const scope = emailScope(props)
  if (fileHref?.startsWith('data:')) {
    throw new Error('@fairgarden/design email: AddToCalendar needs the calendar file served at an address; mail clients block data: links.')
  }
  const { google, outlook } = calendarLinks(event)
  const hidden = scope.styles.add({ light: {}, print: { display: 'none' } })
  return (
    <div className={hidden}>
      <Inline stack>
        <Button href={google} variant={variant} size="sm">
          {googleLabel}
        </Button>
        <Button href={outlook} variant={variant} size="sm">
          {outlookLabel}
        </Button>
        {fileHref != null && fileLabel != null ? (
          <Button href={fileHref} variant={variant} size="sm">
            {fileLabel}
          </Button>
        ) : null}
      </Inline>
    </div>
  )
}
