import { emailResponse } from '@/components/emailResponse'
import { AddToCalendarInvitation } from '@/app/(lib)/email/add-to-calendar/demos/invitation/AddToCalendarInvitation'

/** The invitation, its calendar file linked by the absolute address this site serves it at (./event.ics). */
export function GET(request: Request) {
  return emailResponse(<AddToCalendarInvitation fileHref={new URL('/preview/email/add-to-calendar/demos/invitation/event.ics', request.url).href} />)
}
