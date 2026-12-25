import { emailResponse } from '@/components/emailResponse'
import { BadgeBasic } from '@/app/(lib)/email/badge/demos/basic/BadgeBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<BadgeBasic />)
}
