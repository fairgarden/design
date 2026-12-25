import { emailResponse } from '@/components/emailResponse'
import { MeterBasic } from '@/app/(lib)/email/meter/demos/basic/MeterBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<MeterBasic />)
}
