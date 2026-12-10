import { emailResponse } from '@/components/emailResponse'
import { BadgeGrounds } from '@/app/(lib)/email/badge/demos/grounds/BadgeGrounds'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<BadgeGrounds />)
}
