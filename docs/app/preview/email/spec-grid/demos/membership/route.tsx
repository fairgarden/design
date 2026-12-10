import { emailResponse } from '@/components/emailResponse'
import { SpecGridMembership } from '@/app/(lib)/email/spec-grid/demos/membership/SpecGridMembership'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<SpecGridMembership />)
}
