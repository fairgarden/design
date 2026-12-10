import { emailResponse } from '@/components/emailResponse'
import { EmailComplete } from '@/app/(lib)/email/email/demos/complete/EmailComplete'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<EmailComplete />)
}
