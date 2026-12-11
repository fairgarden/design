import { emailResponse } from '@/components/emailResponse'
import { InlineActions } from '@/app/(lib)/email/inline/demos/actions/InlineActions'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<InlineActions />)
}
