import { emailResponse } from '@/components/emailResponse'
import { StatBasic } from '@/app/(lib)/email/stat/demos/basic/StatBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<StatBasic />)
}
