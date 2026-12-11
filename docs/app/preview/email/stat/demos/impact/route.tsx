import { emailResponse } from '@/components/emailResponse'
import { StatImpact } from '@/app/(lib)/email/stat/demos/impact/StatImpact'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<StatImpact />)
}
