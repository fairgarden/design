import { emailResponse } from '@/components/emailResponse'
import { CardNewsletter } from '@/app/(lib)/email/card/demos/newsletter/CardNewsletter'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<CardNewsletter />)
}
