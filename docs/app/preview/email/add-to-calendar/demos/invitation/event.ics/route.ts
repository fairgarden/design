import { calendarFile } from '@fairgarden/design/data/event-calendar/calendar'
import { event } from '@/app/(lib)/email/add-to-calendar/demos/invitation/AddToCalendarInvitation'

export const dynamic = 'force-static'

/** The invitation's calendar file, as an app serves one: `calendarFile` as text/calendar, downloaded by its event's name. */
export function GET() {
  return new Response(calendarFile(event), {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': 'attachment; filename="spring-work-day.ics"',
    },
  })
}
