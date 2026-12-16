'use client'

import { AddToCalendar, EventCalendar } from '@fairgarden/design/data/event-calendar'
import styles from './month.module.css'

const events = [
  { id: 'board', title: 'Board meeting', date: '2027-03-04', time: '7 pm', href: '#board' },
  { id: 'workday', title: 'Spring workday', date: '2027-03-13', time: '9 am', href: '#workday' },
  { id: 'seeds', title: 'Seed swap', date: '2027-03-13', time: '1 pm', href: '#seeds' },
  { id: 'tour', title: 'Plot tour', date: '2027-03-13', time: '3 pm', href: '#tour' },
  { id: 'potluck', title: 'Potluck', date: '2027-03-13', time: '6 pm', href: '#potluck' },
  { id: 'annual', title: 'Annual meeting', date: '2027-03-25', time: '6:30 pm', href: '#annual' },
]

/** March's events, and the annual meeting offered to the reader's calendar. */
export function EventCalendarMonth() {
  return (
    <div className={styles.stack}>
      <EventCalendar
        events={events}
        defaultMonth="2027-03"
        previousLabel="Previous month"
        nextLabel="Next month"
        moreLabel={(count) => `${count} more`}
        emptyText="No events this month"
      />
      <AddToCalendar
        event={{ title: 'Annual meeting', start: '2027-03-25T18:30:00-04:00', end: '2027-03-25T20:30:00-04:00', location: 'Riverside Community Garden' }}
        label="Add to Calendar"
        googleLabel="Google Calendar"
        outlookLabel="Outlook"
        fileLabel="Download (.ics)"
        fileName="annual-meeting.ics"
      />
    </div>
  )
}
