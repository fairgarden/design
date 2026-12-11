import { emailResponse } from '@/components/emailResponse'
import { BadgeKinds } from '@/app/(lib)/email/badge/demos/kinds/BadgeKinds'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<BadgeKinds />)
}
