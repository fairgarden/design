import * as React from 'react'
import { AddToCalendar, eventTime } from '@fairgarden/design/email/add-to-calendar'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { SpecGrid, SpecGridItem } from '@fairgarden/design/email/spec-grid'
import { Text } from '@fairgarden/design/email/text'

export const event = {
  title: 'Spring work day',
  start: '2027-04-10T09:00:00-04:00',
  end: '2027-04-10T12:00:00-04:00',
  timeZone: 'America/New_York',
  location: 'Riverside Community Garden, 40 River Road',
}

/**
 * An invitation: what, when and where, then the reader's calendar. The
 * calendar file is the app's own route returning `calendarFile(event)`,
 * linked by its absolute address.
 */
export function AddToCalendarInvitation({ fileHref = 'https://example.org/events/spring-work-day.ics' }: { fileHref?: string }) {
  return (
    <Email preview="Spring work day, April 10" lang="en">
      <Section gap={5}>
        <Text type="h2">Spring work day</Text>
        <Text>Bring gloves; we have tools, coffee and seedlings for every plot.</Text>
        <SpecGrid label="Event details">
          <SpecGridItem label="When">{eventTime(event, { locale: 'en-US' })}</SpecGridItem>
          <SpecGridItem label="Where">{event.location}</SpecGridItem>
        </SpecGrid>
        <AddToCalendar
          event={event}
          googleLabel="Google Calendar"
          outlookLabel="Outlook"
          fileHref={fileHref}
          fileLabel="Other calendars"
        />
      </Section>
    </Email>
  )
}
