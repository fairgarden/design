import { emailResponse } from '@/components/emailResponse'
import { LinkBasic } from '@/app/(lib)/email/link/demos/basic/LinkBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<LinkBasic />)
}
