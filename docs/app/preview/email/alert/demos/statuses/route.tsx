import { emailResponse } from '@/components/emailResponse'
import { AlertStatuses } from '@/app/(lib)/email/alert/demos/statuses/AlertStatuses'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<AlertStatuses />)
}
