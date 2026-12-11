import { emailResponse } from '@/components/emailResponse'
import { MeterCampaign } from '@/app/(lib)/email/meter/demos/campaign/MeterCampaign'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<MeterCampaign />)
}
