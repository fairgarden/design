import { emailResponse } from '@/components/emailResponse'
import { CTABlockFields } from '@/app/(lib)/email/cta-block/demos/fields/CTABlockFields'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<CTABlockFields />)
}
