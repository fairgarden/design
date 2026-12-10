import { emailResponse } from '@/components/emailResponse'
import { IndexRowsEvents } from '@/app/(lib)/email/index-rows/demos/events/IndexRowsEvents'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<IndexRowsEvents />)
}
