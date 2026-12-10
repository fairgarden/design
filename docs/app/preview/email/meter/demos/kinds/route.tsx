import { emailResponse } from '@/components/emailResponse'
import { MeterKinds } from '@/app/(lib)/email/meter/demos/kinds/MeterKinds'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<MeterKinds />)
}
