import { emailResponse } from '@/components/emailResponse'
import { StackGaps } from '@/app/(lib)/email/stack/demos/gaps/StackGaps'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<StackGaps />)
}
