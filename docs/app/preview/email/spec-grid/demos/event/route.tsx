import { emailResponse } from '@/components/emailResponse'
import { SpecGridEvent } from '@/app/(lib)/email/spec-grid/demos/event/SpecGridEvent'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<SpecGridEvent />)
}
