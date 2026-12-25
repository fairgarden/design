import { emailResponse } from '@/components/emailResponse'
import { CardBasic } from '@/app/(lib)/email/card/demos/basic/CardBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<CardBasic />)
}
