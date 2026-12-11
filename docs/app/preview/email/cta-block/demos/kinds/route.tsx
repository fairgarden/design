import { emailResponse } from '@/components/emailResponse'
import { CTABlockKinds } from '@/app/(lib)/email/cta-block/demos/kinds/CTABlockKinds'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<CTABlockKinds />)
}
