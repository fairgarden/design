import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { calendarLinks } from '@fairgarden/design/data/event-calendar/calendar'
import { AddToCalendar as EmailAddToCalendar } from '@fairgarden/design/email/add-to-calendar'
import type { ParityCases, Target } from '../parity'

export const cases: ParityCases = {}

const event = {
  title: 'Spring work day',
  start: '2027-04-10T09:00:00-04:00',
  end: '2027-04-10T12:00:00-04:00',
  location: 'Riverside Community Garden',
}
const file = 'https://example.org/events/spring-work-day.ics'
const { google, outlook } = calendarLinks(event)
const link = (name: string) => ({ web: { role: 'link', name } as Target, email: { role: 'link', name } as Target })

// The web offers the three in a menu; the email in a row of the small outline buttons the menu's trigger is.
// The web's row wraps, as every row of Buttons does [D106]: in one that can't, a phone squeezes the labels onto two lines.
// Neither prints: the web's trigger is an action button, which print hides.
for (const { id, ground, field } of [{ id: 'paper' }, { id: 'night', ground: 'night' as const }, { id: 'forest', field: 'forest' as const }]) {
  cases[id] = {
    ground,
    field,
    web: () => (
      <div data-calendar-row="" style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        <style>{'@media print{[data-calendar-row]{display:none!important}}'}</style>
        <Button variant="outline" size="sm" render={<a href={google} />} nativeButton={false}>
          Google Calendar
        </Button>
        <Button variant="outline" size="sm" render={<a href={outlook} />} nativeButton={false}>
          Outlook
        </Button>
        <Button variant="outline" size="sm" render={<a href={file} />} nativeButton={false}>
          Other calendars
        </Button>
      </div>
    ),
    email: () => (
      <EmailAddToCalendar event={event} googleLabel="Google Calendar" outlookLabel="Outlook" fileHref={file} fileLabel="Other calendars" />
    ),
    targets: [
      { ...link('Google Calendar'), checks: ['paint', 'type', 'box', 'text'] },
      { ...link('Other calendars'), checks: ['paint', 'type', 'box', 'text'] },
    ],
  }
}
